'use strict';
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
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
// electron-builder moves build-assets to resources/optional-apps in a packaged EXE.
// In local development those files live under desktop-beta/build-assets instead.
const optional = (...parts) => app.isPackaged
  ? path.join(process.resourcesPath, 'optional-apps', ...parts)
  : path.join(__dirname, 'build-assets', ...parts);
const fgmExe = () => app.isPackaged
  ? path.join(process.resourcesPath, 'FGM-Shield', 'FGM-Shield.exe')
  : path.join(__dirname, 'dist', 'FGM-Shield', 'FGM-Shield.exe');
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

// The complete tester build carries a portable CPU llama.cpp engine and a GGUF
// under resources/optional-apps/local-ai. No API key, wallet or model download
// is requested from the tester. Existing Ollama installations are untouched.
const BUNDLED_AI_NAME = 'skynz-qwen2.5-1.5b';
const BUNDLED_AI_PORT = 18623;
const BUNDLED_AI_URL = LOOPBACK + ':' + BUNDLED_AI_PORT;
const bundledExe = () => optional('local-ai','llama-server.exe');
const bundledModel = () => optional('local-ai','skynz-qwen2.5-1.5b-q4_k_m.gguf');
let bundledProcess = null;
let bundledStarting = false;
let bundledError = '';
let ollamaStartAttempted = false;

async function ollamaStatus() {
  try {
    const result = await readJson(LOOPBACK + ':11434/api/tags', {}, 1200);
    const models = Array.isArray(result.models)
      ? result.models.map(m => m.name).filter(n => typeof n === 'string') : [];
    const preferred = ['qwen2.5:3b','qwen3:4b'].find(name => models.includes(name));
    return { ready: models.length > 0, runtime: true, provider: 'ollama',
      models, selected: preferred || models[0] || null };
  } catch {
    return { ready:false, runtime:false, provider:'ollama', models:[], selected:null };
  }
}
async function bundledStatus() {
  try {
    const models = await readJson(BUNDLED_AI_URL + '/v1/models', {}, 1000);
    const entries = Array.isArray(models.data) ? models.data : [];
    if (!entries.some(entry => entry.id === BUNDLED_AI_NAME)) throw new Error('Not SKYNZ model');
    const health = await readJson(BUNDLED_AI_URL + '/health', {}, 1000);
    if (health.status !== 'ok') throw new Error('Still loading');
    return {ready:true,runtime:true,provider:'bundled',
      models:[BUNDLED_AI_NAME],selected:BUNDLED_AI_NAME};
  } catch {
    return {ready:false,runtime:false,provider:'bundled',models:[],selected:null};
  }
}
function hasBundledAI() {
  try {
    return isFile(bundledExe()) &&
      fs.statSync(bundledModel()).isFile() &&
      fs.statSync(bundledModel()).size > 700 * 1024 * 1024;
  } catch { return false; }
}
async function modelStatus() {
  const local = await ollamaStatus();
  if (local.ready) return local;
  const packed = await bundledStatus();
  if (packed.ready) return packed;
  return {ready:false,runtime:local.runtime || bundledStarting,
    provider:hasBundledAI() ? 'bundled' : 'none', selected:null,
    starting:bundledStarting,
    models:local.models,
    message: bundledError || (hasBundledAI()
      ? (bundledStarting ? 'Starting the included local AI model…' : 'Local AI has not started yet.')
      : 'This installer does not contain the offline AI model.')};
}
async function startExistingOllama() {
  let status = await ollamaStatus();
  if (status.ready || ollamaStartAttempted) return status;
  ollamaStartAttempted = true;
  if (status.runtime) return status;
  const home = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || '';
  const candidates = [
    path.join(home, 'Programs', 'Ollama', 'ollama.exe'),
    path.join(programFiles, 'Ollama', 'ollama.exe')
  ];
  const executable = candidates.find(isFile);
  if (!executable) return status;
  try {
    ollamaProcess = spawn(executable, ['serve'], {
      windowsHide:true,stdio:'ignore',
      env:{...process.env,OLLAMA_HOST:'127.0.0.1:11434'}
    });
    ollamaProcess.on('error', () => {});
    for (let attempt=0;attempt<12;attempt++) {
      await new Promise(resolve => setTimeout(resolve,500));
      status = await ollamaStatus();
      if (status.runtime) break;
    }
  } catch { /* Fall back to the included CPU engine. */ }
  return status;
}
function startBundledAI() {
  if (quitting || bundledStarting || bundledProcess || !hasBundledAI()) return;
  bundledStarting = true;
  bundledError = '';
  try {
    const cpuThreads = Math.max(2, Math.min(6, os.cpus().length - 1));
    bundledProcess = spawn(bundledExe(), [
      '--model', bundledModel(), '--alias', BUNDLED_AI_NAME,
      '--host','127.0.0.1','--port',String(BUNDLED_AI_PORT),
      '--ctx-size','2048','--threads',String(cpuThreads),
      '--n-gpu-layers','0'
    ], {
      windowsHide:true,stdio:'ignore',cwd:path.dirname(bundledExe()),
      env:{...process.env}
    });
    bundledProcess.on('error', () => {
      bundledError = 'The included AI engine could not start on this computer.';
      bundledStarting = false;
      bundledProcess = null;
    });
    bundledProcess.on('exit', (code) => {
      if (!quitting) bundledError = 'The local AI stopped unexpectedly (exit ' + code + ').';
      bundledStarting = false;
      bundledProcess = null;
    });
  } catch {
    bundledError = 'Could not start the included CPU AI engine.';
    bundledStarting = false;
    bundledProcess = null;
  }
}
async function ensureLocalAI() {
  const running = await modelStatus();
  if (running.ready) return running;
  // Let existing installations win. Never reinstall or modify the user's models.
  const existing = await startExistingOllama();
  if (existing.ready) return existing;
  // If Ollama has no downloaded models, use the packaged model instead.
  startBundledAI();
  return modelStatus();
}
async function waitForLocalAI(maxMs=75000) {
  const deadline = Date.now() + maxMs;
  let status = await ensureLocalAI();
  while (!status.ready && status.starting && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve,1800));
    status = await modelStatus();
  }
  return status;
}

async function fgmHealth() {
  try {
    const result = await readJson(LOOPBACK + ':8090/api/health', {}, 1200);
    return result.app === 'FGM Shield';
  } catch { return false; }
}

async function openLocalPage(urlOrFile, isUrl = false, trustedDesigner = false) {
  const win = new BrowserWindow({
    width: 1120, height: 790, minWidth: 680, minHeight: 500,
    backgroundColor: '#111827', title: 'SKYNZ Creator App',
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true,
      ...(trustedDesigner ? {preload: path.join(__dirname,'preload.cjs')} : {}) }
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  try {
    // Report success only after Electron has actually loaded the tool's window.
    if (isUrl) await win.loadURL(urlOrFile);
    else await win.loadFile(urlOrFile);
    return { ok: true };
  } catch {
    if (!win.isDestroyed()) win.destroy();
    return { ok: false, message: 'The tool was included but its window could not load. Please report this in Beta Feedback.' };
  }
}

async function launchFgm() {
  if (await fgmHealth()) return openLocalPage(LOOPBACK + ':8090', true);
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
      if (await fgmHealth()) return openLocalPage(LOOPBACK + ':8090', true);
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
  if (await affiliateHealth()) return openLocalPage(LOOPBACK + ':8767', true);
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
        return openLocalPage(LOOPBACK + ':8767', true);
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
  // App availability must not be held hostage by model discovery/startup.
  // The offline model is initialized separately after the window opens.
  apps: availableApps(),
  obs: await obsStatus(),
  model: await modelStatus(),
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
  return openLocalPage(target, false, id === 'designer');
});

ipcMain.handle('skynz:obs-status', () => obsStatus());
ipcMain.handle('skynz:obs-launch', async () => {
  const exe = obsExecutable();
  if (!exe) return { ok: false, message: 'Install OBS Studio to use the local recording and streaming controller.' };
  // Never spawn a second OBS when it is already running, including in another
  // signed-in Windows session. Preserve the user's current scenes and recording.
  if (process.platform === 'win32') {
    const tasks = spawnSync('tasklist', ['/FI', 'IMAGENAME eq obs64.exe', '/NH'], {
      windowsHide: true, encoding: 'utf8', timeout: 3000
    });
    if (tasks.status === 0 && /obs64\.exe/i.test(tasks.stdout || '')) {
      return { ok: true, message: 'OBS is already running. Use Connect to control it; if it is in another Windows account, first check that session.' };
    }
  }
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
  const status = await waitForLocalAI();
  if (!status.ready) return { ok: false, message: status.message || 'Local AI is not ready. Check the SKYNZ AI status and try again.' };
  try {
    const messages = [
      { role: 'system', content: 'You are Lippy, the SKYNZ local creative assistant. Be concise, helpful and candid.' },
      { role: 'user', content: prompt }
    ];
    const useOllama = status.provider === 'ollama';
    const data = await readJson(useOllama
      ? LOOPBACK + ':11434/api/chat'
      : BUNDLED_AI_URL + '/v1/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(useOllama
        ? {model:status.selected,stream:false,messages}
        : {model:BUNDLED_AI_NAME,stream:false,messages,max_tokens:512,temperature:0.65})
    }, 180000);
    const content = useOllama ? data?.message?.content : data?.choices?.[0]?.message?.content;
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
  // A small, local diagnostic for Windows packaging tests and beta troubleshooting.
  // It does not start tools or disclose personal paths, credentials, or model data.
  if (process.argv.includes('--skynz-verify')) {
    const apps = availableApps();
    const required = ['fgm', 'affiliate', 'video', 'designer', 'mastering'];
    const missing = required.filter(id => !apps[id]);
    try {
      fs.writeFileSync(path.join(app.getPath('temp'), 'skynz-beta-app-check.json'),
        JSON.stringify({version: app.getVersion(), apps, missing}, null, 2), 'utf8');
      app.exit(missing.length ? 2 : 0);
    } catch {
      app.exit(3);
    }
    return;
  }
  createWindow();
  // Do not block application tiles while checking/starting local CPU AI.
  void ensureLocalAI().catch(() => {});
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => {
  if (quitting) return;
  quitting = true;
  try { fgmProcess?.kill(); } catch {}
  try { affiliateProcess?.kill(); } catch {}
  try { ollamaProcess?.kill(); } catch {}
  try { bundledProcess?.kill(); } catch {}
  try { obsClient.disconnect(); } catch {}
});
