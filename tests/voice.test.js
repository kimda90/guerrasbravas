import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoice } from '../src/voice.js';

function stream() {
  const track = new EventTarget();
  Object.assign(track, { readyState: 'live', stops: 0,
    stop() { this.stops += 1; this.readyState = 'ended'; } });
  return { track, getTracks: () => [track], getAudioTracks: () => [track] };
}

function fixture(t, getUserMedia, play = () => Promise.resolve()) {
  const document = new EventTarget();
  document.hidden = false;
  const audio = [], published = [], states = [], controllers = [];
  let requests = 0;
  class FakeAudio {
    constructor() { this.srcObject = null; this.paused = false; this.plays = 0; audio.push(this); }
    play() { this.plays += 1; return play(this); }
    pause() { this.paused = true; }
  }
  const globals = { document, Audio: FakeAudio, navigator: { mediaDevices: getUserMedia ? {
    getUserMedia: options => { requests += 1; return getUserMedia(options); },
  } : undefined } };
  const descriptors = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  t.after(() => {
    for (const voice of controllers) voice.dispose();
    for (const key of Object.keys(globals)) {
      if (descriptors[key]) Object.defineProperty(globalThis, key, descriptors[key]);
      else delete globalThis[key];
    }
  });
  return { document, audio, published, states, get requests() { return requests; },
    create(setStream = value => published.push(value)) {
      const voice = createVoice({ setStream, changed: (state, message) => states.push({ state, message }) });
      controllers.push(voice);
      return voice;
    },
  };
}

const flush = () => new Promise(resolve => setImmediate(resolve));

test('voice starts off and publishes the microphone only after explicit activation', async t => {
  const local = stream();
  const f = fixture(t, async options => {
    assert.deepEqual(options, { audio: { echoCancellation: true }, video: false });
    return local;
  });
  const voice = f.create();
  voice.remote('other', stream());
  voice.retryPlayback();
  assert.equal(f.requests, 0);
  assert.equal(f.audio.length, 0);
  assert.deepEqual(f.states, [{ state: 'off', message: '' }]);
  await voice.toggle();
  assert.equal(f.requests, 1);
  assert.equal(f.states.at(-1).state, 'on');
  assert.deepEqual(f.published, [local]);
  await voice.toggle();
  assert.equal(local.track.stops, 1);
  assert.deepEqual(f.published, [local, null]);
  assert.equal(f.states.at(-1).state, 'off');
});

test('a canceled or hidden pending permission request never publishes its eventual stream', async t => {
  let grant;
  const f = fixture(t, () => new Promise(resolve => { grant = resolve; }));
  const voice = f.create();
  for (const cancel of ['toggle', 'hide']) {
    f.document.hidden = false;
    const pending = voice.toggle();
    assert.equal(f.states.at(-1).state, 'requesting');
    if (cancel === 'toggle') await voice.toggle();
    else { f.document.hidden = true; f.document.dispatchEvent(new Event('visibilitychange')); }
    const late = stream();
    grant(late);
    await pending;
    assert.equal(late.track.stops, 1);
    assert.equal(f.states.at(-1).state, 'off');
    assert.deepEqual(f.published, []);
  }
  await voice.toggle();
  assert.equal(f.requests, 2, 'a hidden page does not request microphone access');
});

test('denied permission and unavailable microphone APIs remain off with a useful message', async t => {
  const f = fixture(t, async () => { throw Object.assign(new Error('denied'), { name: 'NotAllowedError' }); });
  const voice = f.create();
  await voice.toggle();
  assert.equal(f.states.at(-1).state, 'off');
  assert.match(f.states.at(-1).message, /permiso/);
  assert.deepEqual(f.published, []);
  globalThis.navigator.mediaDevices = undefined;
  await voice.toggle();
  assert.match(f.states.at(-1).message, /HTTPS/);
  assert.equal(f.requests, 1);
});

test('remote audio retries blocked playback and reset removes speakers and stops the microphone', async t => {
  const local = stream();
  const f = fixture(t, async () => local, speaker => speaker.plays === 1 ? Promise.reject(new Error('autoplay')) : Promise.resolve());
  const voice = f.create();
  await voice.toggle();
  const remote = stream();
  voice.remote('other', remote);
  await flush();
  assert.equal(f.audio[0].srcObject, remote);
  assert.match(f.states.at(-1).message, /Tocá la pantalla/);
  voice.retryPlayback();
  await flush();
  assert.equal(f.audio[0].plays, 2);
  assert.equal(f.states.at(-1).message, '');
  voice.remote('other', null);
  assert.equal(f.audio[0].paused, true);
  assert.equal(f.audio[0].srcObject, null);
  voice.remote('other', remote);
  await flush();
  local.track.dispatchEvent(new Event('ended'));
  assert.equal(local.track.stops, 1);
  assert.equal(f.audio[1].paused, true);
  assert.equal(f.audio[1].srcObject, null);
  assert.deepEqual(f.published, [local, null]);
  assert.match(f.states.at(-1).message, /desconectó el micrófono/);
  voice.dispose();
  await voice.toggle();
  assert.equal(f.requests, 1, 'disposed controllers cannot reactivate the microphone');
});

test('a room rejecting voice stops all local microphone tracks immediately', async t => {
  const local = stream();
  const f = fixture(t, async () => local);
  const voice = f.create(value => { f.published.push(value); return false; });
  await voice.toggle();
  assert.equal(local.track.stops, 1);
  assert.deepEqual(f.published, [local, null]);
  assert.equal(f.states.at(-1).state, 'off');
  assert.match(f.states.at(-1).message, /no está disponible/);
});
