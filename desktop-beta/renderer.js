'use strict';
const apps = [
  { id:'fgm', symbol:'◈', name:'FGM Shield', detail:'Manage recurring costs and review renewal dates with private local storage.' },
  { id:'affiliate', symbol:'◎', name:'Affiliate Finder', detail:'The recovered original Affiliate Intelligence app, integrated as a private Windows component when packaged.' },
  { id:'video', symbol:'▶', name:'Music Video Studio', detail:'Six offline styles including Dancing Logo, Normal, Comedy, Silhouette and Cartoon + Lights. WebM export.' },
  { id:'designer', symbol:'✎', name:'AI Creator Designer', detail:'Local creator-page designer with live preview, saved drafts and optional Lippy drafting.' },
  { id:'mastering', symbol:'♫', name:'Mastering & Sound FX', detail:'AudioMass audio editor with EQ, compression, effects and export. No separate music DAW.' },
  { id:'obs', symbol:'▣', name:'OBS & Recording', detail:'Local OBS scene selection, recording and stream control. Uses an existing OBS installation.' }
];
const $ = id => document.getElementById(id);
const ACCENTS = Object.freeze({slate:'#bacbdc',purple:'#c5a8ff',blue:'#91caff',green:'#9ff280'});
function applyAccent(name) {
  const selected = Object.hasOwn(ACCENTS, name) ? name : 'slate';
  document.documentElement.style.setProperty('--green', ACCENTS[selected]);
  document.documentElement.dataset.accent = selected;
  $('accent-choice').value = selected;
  try { localStorage.setItem('skynz-desktop-accent',selected); } catch {}
}
let savedAccent = 'slate';
try { savedAccent = localStorage.getItem('skynz-desktop-accent') || 'slate'; } catch {}
applyAccent(savedAccent);
$('accent-choice').addEventListener('change', e=>applyAccent(e.target.value));
function toast(message) { const t = $('toast'); t.textContent = message; t.classList.add('show'); clearTimeout(window.toastTimer); window.toastTimer = setTimeout(() => t.classList.remove('show'), 6500); }
async function run(id) {
  try { const result = await window.skynz.launch(id); if (result?.panel) document.getElementById(result.panel)?.scrollIntoView({behavior:'smooth'}); else if (!result?.ok) toast(result?.message || 'Unable to open this app.'); }
  catch { toast('Unable to open this app.'); }
}
function renderCards(available) {
  const wrap = $('cards'); wrap.replaceChildren();
  for (const a of apps) {
    const installed = Boolean(available[a.id]);
    const card = document.createElement('article'); card.className = 'card';
    const symbol = document.createElement('div'); symbol.className = 'app-icon'; symbol.textContent = a.symbol;
    const heading = document.createElement('h3'); heading.textContent = a.name;
    const detail = document.createElement('p'); detail.textContent = a.detail;
    const foot = document.createElement('div'); foot.className = 'card-bottom';
    const status = document.createElement('span'); status.className = installed ? 'state ready' : 'state';
    status.textContent = installed ? '● INCLUDED' : 'NOT IN THIS BUILD';
    const btn = document.createElement('button'); btn.type = 'button';
    btn.textContent = installed ? 'Open app ↗' : 'Pending'; btn.disabled = !installed;
    btn.addEventListener('click', () => run(a.id));
    foot.append(status, btn); card.append(symbol, heading, detail, foot); wrap.append(card);
  }
  $('app-count').textContent = Object.values(available).filter(Boolean).length + ' of ' + apps.length;
}
let currentOBS = { connected: false, installed: false };
function renderOBS(o) {
  currentOBS = o || {connected:false,installed:false};
  $('obs-status').textContent = currentOBS.connected ? '● CONNECTED' : 'NOT CONNECTED';
  $('obs-message').textContent = currentOBS.connected
    ? ('Connected to OBS. ' + (currentOBS.streaming ? 'Streaming LIVE. ' : 'Stream stopped. ') + (currentOBS.recording ? 'Recording ACTIVE.' : 'Recording stopped.'))
    : ('OBS Studio: ' + (currentOBS.installed ? 'installed' : 'not detected') + '. Connect using the OBS WebSocket password, if enabled.');
  $('obs-record').disabled = !currentOBS.connected;
  $('obs-stream').disabled = !currentOBS.connected;
  $('obs-scene').disabled = !currentOBS.connected;
  $('obs-scenes').disabled = !currentOBS.connected;
  $('obs-record').textContent = currentOBS.recording ? 'Stop Recording' : 'Start Recording';
  $('obs-stream').textContent = currentOBS.streaming ? 'Stop Stream' : 'Go Live';
  const scenes = $('obs-scenes'); scenes.replaceChildren();
  const arr = Array.isArray(currentOBS.scenes) ? currentOBS.scenes : [];
  for (const name of arr) {
    const item = document.createElement('option'); item.value = name; item.textContent = name;
    scenes.append(item);
  }
  if (currentOBS.activeScene && arr.includes(currentOBS.activeScene)) scenes.value = currentOBS.activeScene;
  if (!arr.length) { const item = document.createElement('option'); item.textContent = 'Connect to OBS first'; scenes.append(item); }
}
async function obsLaunch() {
  try {
    const result = await window.skynz.obsLaunch();
    if (result?.message) toast(result.message);
    if (result?.ok) renderOBS(await window.skynz.obsStatus());
  } catch { toast('Could not check or open OBS Studio.'); }
}
async function obsConnect() {
  const pwd = $('obs-password').value; $('obs-connect').disabled = true;
  try {
    const result = await window.skynz.obsConnect(pwd); $('obs-password').value = '';
    if (!result.ok) toast(result.message);
    renderOBS(result.status || await window.skynz.obsStatus());
  } catch { toast('OBS connection failed.'); }
  finally { $('obs-connect').disabled = false; }
}
async function obsAction(kind) {
  if (!currentOBS.connected) return;
  const action = kind === 'scene' ? 'scene'
    : ((kind === 'record' ? currentOBS.recording : currentOBS.streaming) ? 'stop' : 'start');
  if (kind === 'stream' && action === 'start' &&
      !window.confirm('Go LIVE now to the streaming destination currently configured inside OBS Studio?')) return;
  if (kind === 'stream' && action === 'stop' &&
      !window.confirm('Stop the current OBS livestream?')) return;
  const selected = kind === 'scene' ? $('obs-scenes').value : undefined;
  try {
    const result = await window.skynz.obsAction(kind,action,selected);
    if (!result.ok) toast(result.message);
    renderOBS(result.status || await window.skynz.obsStatus());
  } catch { toast('OBS command failed.'); }
}
async function refresh() {
  $('refresh').disabled = true;
  try {
    const status = await window.skynz.status();
    renderCards(status.apps || {});
    renderOBS(status.obs);
    const model = status.model;
    $('model-status').textContent = model?.ready
      ? (model.provider === 'bundled' ? 'SKYNZ Offline Qwen · ready' : model.selected)
      : (model?.starting ? 'Starting included AI…' : (model?.message || 'Not connected'));
    $('ai-pill').textContent = model?.ready
      ? '● CONNECTED · ' + (model.provider === 'bundled' ? 'SKYNZ Qwen CPU' : model.selected)
      : (model?.starting ? 'LOADING LOCAL AI…' : 'MODEL NOT READY');
  } catch { toast('Could not check app status.'); }
  finally { $('refresh').disabled = false; }
}
async function ask() {
  const field = $('prompt'); const prompt = field.value.trim();
  if (!prompt) return;
  $('send').disabled = true; $('reply').textContent = 'Lippy is thinking locally…';
  try {
    const result = await window.skynz.chat(prompt);
    $('reply').textContent = result.ok ? result.answer : result.message;
  } catch { $('reply').textContent = 'The local model could not respond.'; }
  finally { $('send').disabled = false; }
}
$('obs-open').addEventListener('click', obsLaunch);
$('obs-connect').addEventListener('click', obsConnect);
$('obs-refresh').addEventListener('click', async () => renderOBS(await window.skynz.obsStatus()));
$('obs-scene').addEventListener('click', () => obsAction('scene'));
$('obs-record').addEventListener('click', () => obsAction('record'));
$('obs-stream').addEventListener('click', () => obsAction('stream'));
$('feedback-save').addEventListener('click', async () => {
  $('feedback-save').disabled = true;
  try {
    const result = await window.skynz.exportFeedback($('feedback-notes').value);
    if (result.ok) $('feedback-message').textContent = result.message;
    else if (!result.canceled) toast(result.message || 'Could not save report.');
  } catch { toast('Could not save report.'); }
  finally { $('feedback-save').disabled = false; }
});
$('refresh').addEventListener('click', refresh);
$('send').addEventListener('click', ask);
$('prompt').addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
window.skynz.version().then(v => { $('beta-tag').textContent = 'BETA ' + v; }).catch(() => {});
refresh();
// A fresh Windows PC may need time to load the bundled CPU model.
setInterval(() => { if (!$('refresh').disabled) refresh(); }, 6500);
