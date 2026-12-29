import React, { useEffect, useRef, useState } from 'react';
import { audioPair, liveMouth, mouthAt, readMouth } from './studioMouth.mjs';

const W = 960;
const H = 540;
const MODES = [
  ['logo', 'Dancing Logo'],
  ['normal', 'Normal'],
  ['comedy', 'Comedy'],
  ['silhouette', 'Silhouette'],
  ['cartoon', 'Cartoon + Lights'],
  ['comedy-silhouette', 'Comedy Silhouette']
];
const PALETTES = {
  neon: ['#0a1229', '#42e7da', '#ef62d6'],
  ember: ['#23101f', '#ffb34c', '#ef5c91'],
  blue: ['#07192a', '#4acbff', '#a889ff']
};
const limit = (n, low, high) => Math.min(high, Math.max(low, n));

function segment(ctx, x1, y1, x2, y2, width, color) {
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function dancer(ctx, time, beat, mode, colors, mouth) {
  const silhouette = mode.includes('silhouette');
  const comedy = mode.includes('comedy');
  const swing = Math.sin(time * 3.5) * (16 + beat * 35);
  const bend = Math.sin(time * 5.2) * (30 + beat * 25);
  const ink = silhouette ? '#050914' : mode === 'cartoon' ? '#f17dd5' : '#4bd9df';
  ctx.save();
  ctx.translate(480 + swing, 335 - Math.abs(Math.sin(time * 4.3)) * (10 + 30 * beat));
  ctx.rotate(Math.sin(time * 2.7) * (0.07 + 0.12 * beat));
  ctx.shadowBlur = silhouette ? 27 : 7;
  ctx.shadowColor = colors[1];
  segment(ctx, -26, 45, -34 - bend * 0.4, 117, 26, ink);
  segment(ctx, -34 - bend * 0.4, 117, -48 - bend, 180, 23, ink);
  segment(ctx, 26, 45, 35 + bend * 0.4, 117, 26, ink);
  segment(ctx, 35 + bend * 0.4, 117, 48 + bend, 180, 23, ink);
  segment(ctx, -31, -80, -72 - bend, -39, 22, ink);
  segment(ctx, -72 - bend, -39, -91 - bend * 1.2, -119, 21, ink);
  segment(ctx, 31, -80, 72 + bend, -39, 22, ink);
  segment(ctx, 72 + bend, -39, 91 + bend * 1.2, -119, 21, ink);
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-39, -108);
  ctx.lineTo(39, -108);
  ctx.lineTo(45, 48);
  ctx.quadraticCurveTo(0, 69, -45, 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = silhouette ? ink : '#f5bf99';
  ctx.beginPath();
  ctx.ellipse(0, -154, comedy ? 69 : 48, comedy ? 76 : 55, 0, 0, 2 * Math.PI);
  ctx.fill();
  if (!silhouette) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#17233c';
    for (const x of [-20, 20]) {
      ctx.beginPath();
      ctx.ellipse(x, -164, comedy ? 15 : 7, comedy ? 20 : 9, 0, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = '#4b2042';
    ctx.beginPath();
    ctx.ellipse(0, comedy ? -124 : -136, comedy ? 25 + mouth * 18 : 12, comedy ? 2 + mouth * 40 : 1.5 + mouth * 17.5, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

function draw(canvas, time, beat, mode, palette, picture, title, mouth) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const colors = PALETTES[palette] || PALETTES.neon;
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.55, '#09101d');
  gradient.addColorStop(1, colors[0]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 10; i++) {
    ctx.save();
    ctx.globalAlpha = 0.08 + 0.17 * beat;
    ctx.fillStyle = i % 2 ? colors[1] : colors[2];
    const shift = Math.sin(time * 0.55 + i) * 250;
    ctx.beginPath();
    ctx.moveTo(480, 500);
    ctx.lineTo(i * 150 - 350 + shift, 0);
    ctx.lineTo(i * 150 - 250 + shift, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 40; i++) {
    const x = (i * 211 + 43) % W;
    const y = (i * 131 + 17) % 450;
    ctx.globalAlpha = 0.18 + Math.abs(Math.sin(time * 1.3 + i)) * (0.3 + 0.35 * beat);
    ctx.fillStyle = i % 2 ? colors[1] : colors[2];
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#101827';
  ctx.fillRect(0, 477, W, 63);
  ctx.strokeStyle = colors[1];
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(480, 476, 115 + beat * 85, 16 + beat * 7, 0, 0, 2 * Math.PI);
  ctx.stroke();

  if (mode === 'logo') {
    if (picture) {
      const factor = Math.min(340 / picture.width, 320 / picture.height);
      const scale = factor * (1 + beat * 0.35 + Math.abs(Math.sin(time * 3.7)) * 0.09);
      const dw = picture.width * scale;
      const dh = picture.height * scale;
      ctx.save();
      ctx.translate(480 + Math.sin(time * 2.5) * (18 + beat * 28), 252 - Math.abs(Math.sin(time * 4.3)) * (25 + beat * 48));
      ctx.rotate(Math.sin(time * 3.2) * (0.1 + beat * 0.21));
      ctx.shadowColor = colors[2];
      ctx.shadowBlur = 25 + 32 * beat;
      ctx.drawImage(picture, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = '#dde8f2';
      ctx.font = 'bold 39px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Select your own logo', 480, 250);
      ctx.font = '24px system-ui';
      ctx.fillStyle = colors[1];
      ctx.fillText('PNG • JPG • WebP', 480, 293);
    }
  } else {
    dancer(ctx, time, beat, mode, colors, mouth);
  }
  if (title.trim()) {
    ctx.textAlign = 'left';
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px system-ui';
    ctx.fillText(title.slice(0, 45), 36, 58);
  }
  ctx.fillStyle = '#b9d3de';
  ctx.textAlign = 'left';
  ctx.font = '18px system-ui';
  ctx.fillText('SKYNZ  •  CREATOR VIDEO STUDIO', 34, 520);
}

export default function OfflineVideoStudio() {
  const canvas = useRef(null);
  const player = useRef(null);
  const graph = useRef(null);
  const recorder = useRef(null);
  const sourceFile = useRef(null);
  const starting = useRef(false);
  const recordingFlag = useRef(false);
  const [mode, setMode] = useState('logo');
  const [palette, setPalette] = useState('neon');
  const [logo, setLogo] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioName, setAudioName] = useState('');
  const [title, setTitle] = useState('');
  const [intensity, setIntensity] = useState(80);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState('Choose your logo and a song. Both stay on your device.');

  useEffect(() => {
    const frequency = new Uint8Array(256);
    const waveform = new Float32Array(512);
    let frame;
    const tick = () => {
      const audio = player.current;
      const source = sourceFile.current;
      const t = source && audio ? audio.currentTime : performance.now() / 1000;
      let mouth = 0;
      let beat = 0.12 + Math.abs(Math.sin(t * 3.3)) * 0.13;
      if (source && graph.current && audio && !audio.paused && !audio.seeking) {
        const analyzer = graph.current.analyser;
        analyzer.getByteFrequencyData(frequency);
        let sum = 0;
        for (let i = 1; i <= 48; i++) sum += frequency[i];
        beat = limit(sum / (48 * 255) * 2.6, 0.03, 1);
        source.beat = beat;
        source.mouth = source.track ? mouthAt(source.track, t, recordingFlag.current)
          : source.guide ? 0 : liveMouth(analyzer, waveform, source.mouth, t - source.last);
        source.last = t;
      }
      if (source) {
        beat = source.beat;
        if (audio && !audio.ended) mouth = source.mouth;
      }
      if (canvas.current) draw(canvas.current, t, beat * intensity / 100, mode, palette, logo, title, mouth * intensity / 100);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, palette, logo, title, intensity]);

  useEffect(() => () => {
    const source = sourceFile.current;
    sourceFile.current = null;
    if (source) URL.revokeObjectURL(source.url);
    if (recorder.current?.state === 'recording') recorder.current.stop();
    if (graph.current) graph.current.context.close().catch(() => {});
  }, []);

  async function setupAudio() {
    if (!graph.current) {
      const Type = window.AudioContext || window.webkitAudioContext;
      if (!Type) throw new Error('Web Audio is unavailable in this browser.');
      const context = new Type();
      const source = context.createMediaElementSource(player.current);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.65;
      const output = context.createMediaStreamDestination();
      source.connect(analyser);
      analyser.connect(context.destination);
      analyser.connect(output);
      graph.current = { context, analyser, output };
    }
    await graph.current.context.resume();
    return graph.current;
  }

  function chooseAudio(event) {
    if (!event.target.files?.length || recordingFlag.current || starting.current) return;
    const pair = audioPair(event.target.files);
    if (!pair) {
      setStatus('Choose one mix and optionally one aligned file ending in .vocals.wav or .guide.wav.');
      return;
    }
    const { file, guide } = pair;
    if (player.current) player.current.pause();
    if (sourceFile.current) URL.revokeObjectURL(sourceFile.current.url);
    const url = URL.createObjectURL(file);
    sourceFile.current = { file, guide, url, track: null, pending: null, last: 0, mouth: 0, beat: 0.12 };
    setAudioUrl(url);
    setAudioName(guide ? file.name+' · Vocal guide: '+guide.name : file.name);
    setPlaying(false);
    setStatus(guide ? 'Checking vocal guide locally…' : 'Song loaded locally. Nothing uploaded.');
  }

  function prepareMouth() {
    const source = sourceFile.current;
    const audio = player.current;
    if (!source || !audio || audio.currentSrc !== source.url || source.pending) return;
    source.pending = readMouth(source.guide || source.file, audio.duration, () => sourceFile.current === source)
      .then(track => {
        if (sourceFile.current !== source) return;
        source.track = track;
        if (source.guide) setStatus(track ? 'Vocal guide ready. Only the original mix will be heard.' :
          'Vocal guide unavailable. Select a matching guide or reselect just the mix.');
      });
  }

  function chooseLogo(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setStatus('Please select a PNG, JPG, or WebP logo.');
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setLogo(image);
      setMode('logo');
      URL.revokeObjectURL(url);
      setStatus('Your logo is ready to dance.');
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setStatus('Could not load that image.');
    };
    image.src = url;
  }

  async function togglePlay() {
    if (starting.current || recordingFlag.current) return;
    if (!audioUrl) { setStatus('Select a song first.'); return; }
    if (!player.current.paused) {
      player.current.pause();
      setPlaying(false);
      return;
    }
    try {
      starting.current = true;
      const source = sourceFile.current;
      await setupAudio();
      if (source !== sourceFile.current) return;
      if (source.guide) {
        prepareMouth();
        await source.pending;
        if (source !== sourceFile.current) return;
        if (!source.track) throw new Error('Check the guide duration and format, or reselect the mix alone.');
      }
      await player.current.play();
      setPlaying(true);
      setStatus('Playing and reacting to your music—entirely offline.');
    } catch (error) {
      setStatus('Playback error: ' + error.message);
    } finally {
      starting.current = false;
    }
  }

  function stopExport() {
    if (recorder.current?.state === 'recording') recorder.current.stop();
    recordingFlag.current = false;
    setRecording(false);
    player.current?.pause();
    setPlaying(false);
  }

  async function exportVideo() {
    if (recordingFlag.current) { stopExport(); return; }
    if (starting.current || recorder.current) return;
    if (!audioUrl) { setStatus('Choose music before exporting.'); return; }
    if (mode === 'logo' && !logo) { setStatus('Press Select Logo and choose your logo first.'); return; }
    if (!window.MediaRecorder || !canvas.current?.captureStream) {
      setStatus('Video export requires a current desktop Chrome or Edge browser.');
      return;
    }
    const source = sourceFile.current;
    let media;
    let failed = false;
    try {
      starting.current = true;
      const audio = await setupAudio();
      if (!source || source !== sourceFile.current) return;
      if (player.current.readyState < 1 || player.current.currentSrc !== source.url) {
        setStatus('Wait for the song to load before exporting.');
        return;
      }
      prepareMouth();
      if (source.pending && !source.track) {
        setStatus('Preparing local audio…');
        await source.pending;
      }
      if (source !== sourceFile.current) return;
      if (source.guide && !source.track) throw new Error('Unable to use this guide. Check its duration or reselect the mix alone.');
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        .find(type => MediaRecorder.isTypeSupported(type));
      if (!mime) throw new Error('This browser cannot export WebM video.');
      player.current.pause();
      player.current.currentTime = 0;
      source.mouth = 0;
      source.last = 0;
      source.beat = 0.12;
      draw(canvas.current, 0, 0.12 * intensity / 100, mode, palette, logo, title, 0);
      media = canvas.current.captureStream(30);
      audio.output.stream.getAudioTracks().forEach(track => media.addTrack(track));
      const pieces = [];
      const rec = new MediaRecorder(media, { mimeType: mime, videoBitsPerSecond: 3500000 });
      recorder.current = rec;
      rec.ondataavailable = event => { if (event.data.size) pieces.push(event.data); };
      rec.onstop = () => {
        media.getVideoTracks().forEach(track => track.stop());
        recorder.current = null;
        if (failed || source !== sourceFile.current) return;
        const file = new Blob(pieces, { type: mime });
        if (file.size) {
          const url = URL.createObjectURL(file);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'SKYNZ-' + mode + '-' + Date.now() + '.webm';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
          setStatus('Video exported as WebM with your music.');
        } else {
          setStatus('Nothing recorded. Please try again.');
        }
        recordingFlag.current = false;
        setRecording(false);
      };
      rec.onerror = () => { failed = true; stopExport(); setStatus('Recording failed. Please try a different browser.'); };
      recordingFlag.current = true;
      setRecording(true);
      rec.start(500);
      await player.current.play();
      if (!recordingFlag.current || recorder.current !== rec) return;
      setPlaying(true);
      setStatus('Recording the full song. Press Stop Export to end early.');
    } catch (error) {
      if (media && !recordingFlag.current && error.name === 'AbortError') return;
      failed = true;
      if (recorder.current?.state !== 'recording') {
        media?.getVideoTracks().forEach(track => track.stop());
        recorder.current = null;
      }
      if (source !== sourceFile.current) return;
      stopExport();
      setStatus('Export error: ' + error.message);
    } finally {
      starting.current = false;
    }
  }

  return (
    <main className="min-h-screen bg-[#080e14] text-white px-4 py-8 md:px-9">
      <div className="max-w-6xl mx-auto">
        <p className="text-emerald-300 tracking-[.18em] font-bold text-sm">SKYNZ / CREATOR CONTROL CENTER</p>
        <h1 className="text-3xl md:text-4xl font-extrabold mt-2">Offline Music Video Studio</h1>
        <p className="mt-2 text-slate-300">Dancing silhouettes, comedy performers, cartoon lights, and your very own dancing logo. No API key, credits, or cloud uploads.</p>
        <div className="mt-7 grid lg:grid-cols-[340px_1fr] gap-6 items-start">
          <section className="bg-[#111e2a] border border-slate-700 rounded-2xl p-5 space-y-5" aria-label="Video controls">
            <fieldset>
              <legend className="font-bold text-lg mb-3">Choose video style</legend>
              <div className="grid grid-cols-2 gap-2">
                {MODES.map(([key, label]) => (
                  <button key={key} type="button" onClick={() => setMode(key)}
                    aria-pressed={mode === key}
                    className={'rounded-xl px-3 py-3 text-sm font-semibold border transition ' +
                      (mode === key ? 'border-emerald-300 bg-emerald-300 text-slate-950' : 'border-slate-600 bg-slate-800 text-white hover:border-emerald-400')}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="block font-semibold">
              Select song
              <input className="block mt-2 w-full text-sm" type="file" accept="audio/*" multiple title="Select the mix and optionally an aligned .vocals.wav file" onChange={chooseAudio} aria-label="Select a music file" />
            </label>
            {audioName && <p className="text-xs text-emerald-300 break-all">Song: {audioName}</p>}
            {mode === 'logo' && (
              <label className="block font-semibold">
                Select Logo
                <input className="block mt-2 w-full text-sm" type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseLogo} aria-label="Select your own logo" />
                <span className="mt-2 block text-xs font-normal text-slate-400">Your own PNG, JPG, or WebP image. Transparent PNG works best. Logos stay on your device.</span>
              </label>
            )}
            <label className="block font-semibold">Video title (optional)
              <input type="text" maxLength={45} value={title} onChange={event => setTitle(event.target.value)}
                className="w-full block mt-2 rounded-lg bg-slate-950 border border-slate-600 px-3 py-3" placeholder="Song or artist title" />
            </label>
            <label className="block font-semibold">Lights
              <select value={palette} onChange={event => setPalette(event.target.value)}
                className="w-full block mt-2 rounded-lg bg-slate-950 border border-slate-600 px-3 py-3">
                <option value="neon">Neon</option><option value="ember">Ember</option><option value="blue">Electric Blue</option>
              </select>
            </label>
            <label className="block font-semibold">Dance intensity: {intensity}%
              <input type="range" min="10" max="100" value={intensity}
                onChange={event => setIntensity(Number(event.target.value))} className="w-full mt-2" />
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={togglePlay}
                className="rounded-xl bg-emerald-300 text-slate-950 font-bold px-5 py-3">{playing ? 'Pause' : 'Play'}</button>
              <button type="button" onClick={exportVideo}
                className={'rounded-xl font-bold px-5 py-3 ' + (recording ? 'bg-rose-300 text-slate-950' : 'bg-cyan-300 text-slate-950')}>
                {recording ? 'Stop Export' : 'Export Video'}
              </button>
            </div>
            <p role="status" aria-live="polite" className="text-sm text-slate-300">{status}</p>
          </section>
          <section aria-label="Live animated preview" className="rounded-2xl overflow-hidden border border-slate-700 bg-black">
            <canvas ref={canvas} width={W} height={H} role="img" aria-label="Live preview of the animated music video"
              className="w-full h-auto block" />
            <div className="p-4 text-sm text-slate-300">Video export: WebM, 960×540, 30 fps (browser support required). MP4 conversion is a separate offline step.</div>
          </section>
        </div>
        <audio ref={player} src={audioUrl} onLoadedMetadata={prepareMouth} onEnded={() => {
          setPlaying(false);
          if (recordingFlag.current) stopExport();
        }} className="hidden" preload="auto" />
      </div>
    </main>
  );
}
