'use strict';
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const OBSWebSocket = require('obs-websocket-js').default;
const obsClient = new OBSWebSocket();
let obsConnected = false;
const obsExecutable = () => {
  const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean);
  return roots.map(root => path.join(root, 'obs-studio', 'bin', '64bit', 'obs64.exe')).find(isFile) || null;
};
async function obsStatus() {
  if (!obsConnected) return { connected: false, installed: !!obsExecutable() };
  try {
    const [scenes, stream, record] = await Promise.all([
      obsClient.call('GetSceneList'), obsClient.call('GetStreamStatus'), obsClient.call('GetRecordStatus')
    ]);
    return {
      connected: true, installed: !!obsExecutable(),
      scenes: scenes.scenes.map(s => s.sceneName),
      activeScene: scenes.currentProgramSceneName,
      streaming: !!stream.outputActive, recording: !!record.outputActive
    };
  } catch {
    obsConnected = false;
    try { await obsClient.disconnect(); } catch {}
    return { connected: false, installed: !!obsExecutable() };
  }
}


const LOOPBACK = 'http://127.0.0.1';
let mainWindow;
let fgmProcess;
let affiliateProcess;
let ollamaProcess;
let quitting = false;
const isFile = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const assetRoot = () => app.isPackaged ? process.resourcesPath : path.join(__dirname);
const optional = (...parts) => path.join(assetRoot(), 'optional-apps', ...parts);
const fgmExe = () => path.join(assetRoot(), 'FGM-Shield', 'FGM-Shield.exe');
const affiliateExe = () => optional('affiliate-finder', 'Affiliate-Finder.exe');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1190, height: 780, minWidth: 780, minHeight: 560,
    backgroundColor: '#101722', title: 'SKYNZ — Creator Control Center',
    icon: path.join(__dirname, 'assets', 'skynz-rabbit.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      webSecurity: true
    }
  });
  mainWindow.removeMenu();
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());
}

async function readJson(url, init = {}, ms = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return await response.json();
  } finally { clearTimeout(timer); }
}

async function modelStatus() {
  try {
    const result = await readJson(LOOPBACK + ':11434/api/tags', {}, 1800);
    const models = Array.isArray(result.models) ? result.models.map(m => m.name).filter(n => typeof n === 'string') : [];
    const preferred = ['qwen2.5:3b', 'qwen3:4b'].find(m => models.includes(m));
    return { ready: models.length > 0, runtime: true, models, selected: preferred || models[0] || null };
  } catch {
    return { ready: false, runtime: false, models: [], selected: null };
  }
}

async function startExistingOllama() {
  let status = await modelStatus();
  if (status.runtime) return status;
  // Never install, replace or update an existing Ollama installation.
  const home = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || '';
  const candidates = [
    path.join(home, 'Programs', 'Ollama', 'ollama.exe'),
    path.join(programFiles, 'Ollama', 'ollama.exe'),
    optional('local-ai', 'ollama.exe')
  ];
  const executable = candidates.find(isFile);
  if (!executable) return status;
  try {
    ollamaProcess = spawn(executable, ['serve'], {
      windowsHide: true, stdio: 'ignore',
      env: { ...process.env, OLLAMA_HOST: '127.0.0.1:11434' }
    });
    ollamaProcess.on('error', () => {});
    for (let attempt = 0; attempt < 12; attempt++) {
      await new Promise(r => setTimeout(r, 450));
      status = await modelStatus();
      if (status.runtime) break;
    }
  } catch { /* Detection failure is reported in the Control Center. */ }
  return status;
}

async function fgmHealth() {
  try {
    const result = await readJson(LOOPBACK + ':8090/api/health', {}, 1200);
    return result.app === 'FGM Shield';
  } catch { return false; }
}

function openLocalPage(urlOrFile, isUrl = false, trustedDesigner = false) {
  const win = new BrowserWindow({
    width: 1120, height: 790, minWidth: 680, minHeight: 500,
    backgroundColor: '#111827', title: 'SKYNZ Creator App',
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true,
      ...(trustedDesigner ? {preload: path.join(__dirname,'preload.cjs')} : {}) }
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  if (isUrl) win.loadURL(urlOrFile);
  else win.loadFile(urlOrFile);
}

async function launchFgm() {
  if (await fgmHealth()) { openLocalPage(LOOPBACK + ':8090', true); return { ok: true }; }
  if (!isFile(fgmExe())) return { ok: false, message: 'FGM Shield executable is not included in this build.' };
  const dbDir = path.join(app.getPath('userData'), 'data');
  fs.mkdirSync(dbDir, { recursive: true });
  try {
    fgmProcess = spawn(fgmExe(), [], {
      windowsHide: true, stdio: 'ignore',
      env: { ...process.env, FGM_DB_PATH: path.join(dbDir, 'fgm_shield.db') }
    });
    fgmProcess.on('error', () => {});
    for (let attempt = 0; attempt < 18; attempt++) {
      await new Promise(r => setTimeout(r, 300));
      if (await fgmHealth()) { openLocalPage(LOOPBACK + ':8090', true); return { ok: true }; }
    }
    return { ok: false, message: 'FGM Shield could not start. Port 8090 may already be occupied.' };
  } catch (e) { return { ok: false, message: 'FGM Shield launch failed: ' + String(e.message).slice(0, 150) }; }
}


async function affiliateHealth() {
  try {
    const result = await readJson(LOOPBACK + ':8767/api/health', {}, 1200);
    return result.ok === true && result.version === '0.1.0';
  } catch { return false; }
}

async function launchAffiliate() {
  if (await affiliateHealth()) { openLocalPage(LOOPBACK + ':8767', true); return {ok: true}; }
  if (!isFile(affiliateExe())) {
    return {ok: false, message: 'The recovered Affiliate Finder is not packaged in this build yet.'};
  }
  const dataDir = path.join(app.getPath('userData'), 'data', 'affiliate-finder');
  fs.mkdirSync(dataDir, {recursive: true});
  try {
    affiliateProcess = spawn(affiliateExe(), ['--no-browser'], {
      windowsHide: true, stdio: 'ignore',
      env: {
        ...process.env,
        SKYNZ_AFFILIATE_PORT: '8767',
        SKYNZ_AFFILIATE_DATA_DIR: dataDir
      }
    });
    affiliateProcess.on('error', () => {});
    for (let attempt = 0; attempt < 24; attempt++) {
      await new Promise(r => setTimeout(r, 350));
      if (await affiliateHealth()) {
        openLocalPage(LOOPBACK + ':8767', true);
        return {ok: true};
      }
    }
    return {ok: false, message: 'Affiliate Finder could not start. Port 8767 may be occupied.'};
  } catch {
    return {ok: false, message: 'Affiliate Finder could not start.'};
  }
}

function availableApps() {
  return {
    fgm: isFile(fgmExe()),
    video: isFile(optional('music-video-studio', 'OPEN-SKYNZ.html')),
    affiliate: isFile(affiliateExe()),
    designer: isFile(optional('ai-designer', 'index.html')),
    mastering: isFile(optional('mastering-sfx', 'index.html')),
    obs: true
  };
}

ipcMain.handle('skynz:version', () => app.getVersion());

ipcMain.handle('skynz:status', async () => ({
  model: await startExistingOllama(),
  apps: availableApps(),
  obs: await obsStatus(),
  platform: 'future-integration'
}));

ipcMain.handle('skynz:launch', async (_event, id) => {
  if (id === 'fgm') return launchFgm();
  if (id === 'affiliate') return launchAffiliate();
  if (id === 'obs') return { ok: true, panel: 'obs-control' };
  const map = {
    video: ['music-video-studio', 'OPEN-SKYNZ.html'],
    designer: ['ai-designer', 'index.html'],
    mastering: ['mastering-sfx', 'index.html']
  };
  if (!Object.hasOwn(map, id)) return { ok: false, message: 'Unknown app.' };
  const [dir, file] = map[id];
  const target = optional(dir, file);
  if (!isFile(target)) return { ok: false, message: 'This existing app has not been added to the installer yet.' };
  openLocalPage(target, false, id === 'designer');
  return { ok: true };
});

ipcMain.handle('skynz:obs-status', () => obsStatus());
ipcMain.handle('skynz:obs-launch', async () => {
  const exe = obsExecutable();
  if (!exe) return { ok: false, message: 'Install OBS Studio to use the local recording and streaming controller.' };
  try {
    const child = spawn(exe, [], { cwd: path.dirname(exe), detached: true, stdio: 'ignore', windowsHide: false });
    child.unref();
    return { ok: true, message: 'OBS Studio was started.' };
  } catch { return { ok: false, message: 'Could not start the local OBS Studio application.' }; }
});
ipcMain.handle('skynz:obs-connect', async (_event, password) => {
  if (typeof password !== 'string' || password.length > 256) return {ok:false, message:'Invalid OBS password.'};
  try {
    if (obsConnected) return {ok:true, status:await obsStatus()};
    await obsClient.connect('ws://127.0.0.1:4455', password);
    obsConnected = true;
    return {ok:true, status:await obsStatus()};
  } catch {
    obsConnected = false;
    return {ok:false, message:'OBS WebSocket was not reachable or the password was incorrect. In OBS Studio, enable Tools → WebSocket Server Settings on port 4455.'};
  }
});
ipcMain.handle('skynz:obs-action', async (_event, kind, action, sceneName) => {
  if (!obsConnected) return {ok:false, message:'Connect to the local OBS WebSocket server first.'};
  if (!['start','stop','scene'].includes(action) || !['stream','record','scene'].includes(kind))
    return {ok:false,message:'Unsupported OBS action.'};
  try {
    if (kind === 'scene' && action === 'scene') {
      if (typeof sceneName !== 'string' || sceneName.length > 200) return {ok:false, message:'Invalid scene.'};
      const list = await obsClient.call('GetSceneList');
      if (!list.scenes.some(s => s.sceneName === sceneName)) return {ok:false, message:'Scene does not exist.'};
      await obsClient.call('SetCurrentProgramScene', {sceneName});
    } else if (kind === 'stream') {
      await obsClient.call(action === 'start' ? 'StartStream' : 'StopStream');
    } else if (kind === 'record') {
      await obsClient.call(action === 'start' ? 'StartRecord' : 'StopRecord');
    } else return {ok:false,message:'Unsupported OBS action.'};
    return {ok:true, status:await obsStatus()};
  } catch {
    return {ok:false,message:'OBS refused the command. Check OBS output configuration and try again.',status:await obsStatus()};
  }
});

ipcMain.handle('skynz:chat', async (_event, userMessage) => {
  const prompt = typeof userMessage === 'string' ? userMessage.trim().slice(0, 3000) : '';
  if (!prompt) return { ok: false, message: 'Type a message first.' };
  const status = await modelStatus();
  if (!status.ready) return { ok: false, message: 'No running local AI model detected. Existing Ollama models are found automatically.' };
  try {
    const data = await readJson(LOOPBACK + ':11434/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: status.selected, stream: false,
        messages: [
          { role: 'system', content: 'You are Lippy, the SKYNZ local creative assistant. Be concise, helpful and candid.' },
          { role: 'user', content: prompt }
        ]
      })
    }, 180000);
    const content = data?.message?.content;
    return typeof content === 'string' && content.trim()
      ? { ok: true, answer: content, model: status.selected }
      : { ok: false, message: 'The local model returned no answer.' };
  } catch { return { ok: false, message: 'The local model did not respond. Try again.' }; }
});

ipcMain.handle('skynz:export-feedback', async (_event, notes) => {
  const feedback = typeof notes === 'string' ? notes.slice(0, 3000) : '';
  const model = await modelStatus();
  const report = {
    product: 'SKYNZ Desktop Beta', version: app.getVersion(),
    generated_at: new Date().toISOString(),
    environment: { os: process.platform, arch: process.arch,
      windows_release: process.platform === 'win32' ? os.release() : null,
      cpu_threads: os.cpus().length, memory_gib_rounded: Math.round(os.totalmem() / (1024 ** 3))
    },
    local_ai: {connected: model.ready, runtime_found: model.runtime, model: model.selected},
    apps_included: availableApps(),
    obs: {installed: Boolean(obsExecutable()), connected: obsConnected},
    notes: feedback,
    warning: 'This report is saved only to the chosen local file. It is not submitted automatically. Review it before sharing.'
  };
  const chosen = await dialog.showSaveDialog(mainWindow, {
    title: 'Save SKYNZ beta feedback report',
    defaultPath: 'SKYNZ-Beta-Feedback.json',
    filters: [{name:'JSON',extensions:['json']}]
  });
  if (chosen.canceled || !chosen.filePath) return {ok:false,canceled:true};
  try {
    fs.writeFileSync(chosen.filePath, JSON.stringify(report,null,2),'utf8');
    return {ok:true,message:'Feedback report saved on your computer.'};
  } catch { return {ok:false,message:'Could not save the report. Choose another folder.'}; }
});
ipcMain.handle('skynz:platform', () => ({
  ok: false, message: 'Account login and blockchain minting will be connected when the SKYNZ platform is ready.'
}));

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => {
  if (quitting) return;
  quitting = true;
  try { fgmProcess?.kill(); } catch {}
  try { affiliateProcess?.kill(); } catch {}
  try { ollamaProcess?.kill(); } catch {}
  try { obsClient.disconnect(); } catch {}
});
