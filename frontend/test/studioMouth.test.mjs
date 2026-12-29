// Run from frontend with Node 22.7+ using node --test test/studioMouth.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyseMouth, readMouth, mouthAt, liveMouth } from '../src/pages/studioMouth.mjs';

const active = () => true;
function fixture(seconds, pulse, stereo = false) {
  const length = Math.round(seconds * 16000);
  const left = Float32Array.from({ length }, (_, i) => pulse(i / 16000) * Math.sin(Math.PI * i / 20));
  const right = stereo && left.map(x => -x);
  return {
    sampleRate: 16000, duration: seconds, length, numberOfChannels: stereo ? 2 : 1,
    getChannelData: channel => channel ? right : left
  };
}

test('Silence, non-finite times and out-of-range positions close the mouth', async () => {
  const silent = await analyseMouth(fixture(1, () => 0), active);
  assert.ok(silent.curve.every(value => value === 0));
  for (const t of [-1, NaN, Infinity, 1, 1.01]) assert.equal(mouthAt(silent, t, false), 0);
});

test('Lookup depends on media time, including after seeking or dropping frames', async () => {
  const track = await analyseMouth(fixture(61, t => t % 30 >= 0.3 && t % 30 < 0.55 ? 0.2 : 0), active);
  for (const start of [60, 0, 30, 0]) {
    assert.equal(mouthAt(track, start + 0.1, false), 0);
    assert.ok(mouthAt(track, start + 0.4, false) > 0.95);
    assert.equal(mouthAt(track, start + 0.7, false), 0);
    assert.ok(Math.abs(mouthAt(track, start + 0.3, false) - mouthAt(track, 0.3, false)) < 0.00001);
  }
});

test('The recording lookback is exactly one frame and does not accumulate', async () => {
  const track = await analyseMouth(fixture(61, t => (t % 1) * 0.4), active);
  for (const t of [0.1, 30.2, 60.3]) {
    assert.ok(Math.abs(mouthAt(track, t + 1 / 30, true) - mouthAt(track, t, false)) < 1e-6);
  }
  assert.equal(mouthAt(track, 0.02, true), 0);
});

test('A short pulse has a symmetric response with no displaced peak', async () => {
  const track = await analyseMouth(fixture(1, t => t >= 0.5 && t < 0.51 ? 0.5 : 0), active);
  const c = track.curve;
  for (let i = 1; i <= 4; i++) assert.equal(c[50 - i], c[50 + i]);
  assert.ok(c[50] > c[48] && c[48] > 0 && c[46] === 0);
});

test('Opposite polarity stereo is as expressive as mono', async () => {
  const pulse = t => Math.sin(7 * t) ** 2;
  const a = await analyseMouth(fixture(1, pulse), active);
  const b = await analyseMouth(fixture(1, pulse, true), active);
  assert.deepEqual(a, b);
  assert.ok(a.curve.some(x => x > 0.9));
});

test('A superseded file cancels between analysis passes', async () => {
  let checks = 0;
  const track = await analyseMouth(fixture(9, () => 0.3), () => ++checks < 2);
  assert.equal(track, null);
  assert.equal(checks, 2);
});

test('Invalid, oversized or long files skip decoding', async () => {
  const file = { size: 1, arrayBuffer: () => assert.fail('Unexpected read') };
  for (const duration of [NaN, Infinity, 0, -1, 601]) assert.equal(await readMouth(file, duration, active), null);
  assert.equal(await readMouth({ ...file, size: 64 * 1024 * 1024 + 1 }, 12, active), null);
});

test('Undecodable and mismatched files fall back without a stale track', async t => {
  const prev = globalThis.window;
  t.after(() => { if (prev === undefined) delete globalThis.window; else globalThis.window = prev; });
  const file = { size: 1, arrayBuffer: async () => new ArrayBuffer(1) };
  globalThis.window = { OfflineAudioContext: class { async decodeAudioData() { throw Error('codec'); } } };
  assert.equal(await readMouth(file, 1, active), null);
  globalThis.window.OfflineAudioContext = class { async decodeAudioData() { return fixture(2, () => 0.2); } };
  assert.equal(await readMouth(file, 1, active), null);
  assert.ok((await readMouth(file, 2, active)).curve.length === 200);
  assert.equal(await readMouth(file, 2, () => false), null);
});

test('Live fallback uses elapsed time across frame rates and resets across a seek', () => {
  const samples = new Float32Array(512);
  const analyser = { getFloatTimeDomainData: a => a.fill(0.1) };
  const run = fps => {
    let value = 0;
    for (let i = 0; i < fps / 10; i++) value = liveMouth(analyser, samples, value, 1 / fps);
    return value;
  };
  assert.equal(liveMouth(analyser, samples, 0.2, 0), 0.2);
  assert.ok(Math.abs(run(30) - run(120)) < 1e-6);
  assert.equal(liveMouth({ getFloatTimeDomainData: a => a.fill(0) }, samples, 1, 1), 0);
});

test('the optional guide can never replace the mix because of file order', async () => {
  const {audioPair} = await import('../src/pages/studioMouth.mjs');
  const file={name:'song.mp3'},guide={name:'song.vocals.wav'};
  assert.deepEqual(audioPair([file]),{file,guide:null});
  assert.deepEqual(audioPair([file,guide]),{file,guide});
  assert.deepEqual(audioPair([guide,file]),{file,guide});
  assert.equal(audioPair([file,{name:'other.wav'}]),null);
  assert.equal(audioPair([guide,{name:'other.guide.wav'}]),null);
});
test('a vocal guide keeps instrumental sections closed on the media timeline',async()=>{
  const track=await analyseMouth(fixture(6,t=>t>3&&t<4?0.3:0),active);
  for (const exportMode of [false,true]) {
    for(const t of [0.25,1,2.7,4.5,5.8])assert.equal(mouthAt(track,t,exportMode),0);
    assert(mouthAt(track,3.5,exportMode)>.8);
  }
});
