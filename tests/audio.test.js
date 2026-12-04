import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio.js';

const STORAGE_KEY = 'guerras-bravas-sound-muted';

class Events extends EventTarget {
  listeners = new Map();
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
    super.addEventListener(type, listener);
  }
  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
    super.removeEventListener(type, listener);
  }
  get listenerCount() { return [...this.listeners.values()].reduce((count, list) => count + list.size, 0); }
}

class Param {
  value = 0;
  setValueAtTime(value) { this.value = value; }
  linearRampToValueAtTime(value) { this.value = value; }
  exponentialRampToValueAtTime(value) { assert.ok(value > 0 && Number.isFinite(value)); this.value = value; }
  cancelScheduledValues() {}
}

class Node {
  connections = new Set();
  disconnects = 0;
  gain = new Param();
  frequency = new Param();
  Q = new Param();
  connect(node) { this.connections.add(node); return node; }
  disconnect() { this.connections.clear(); this.disconnects++; }
}

function fixture(t, options = {}) {
  const document = new Events();
  document.hidden = false;
  const window = new Events();
  const contexts = [], controllers = [];
  const storage = new Map(options.muted ? [[STORAGE_KEY, 'true']] : []);
  class AudioContext extends Events {
    state = 'suspended';
    currentTime = 0;
    sampleRate = 8000;
    destination = new Node();
    nodes = [];
    sources = [];
    buffers = 0;
    resumes = 0;
    closes = 0;
    constructor() { super(); contexts.push(this); }
    node() { const node = new Node(); this.nodes.push(node); return node; }
    createGain() { return this.node(); }
    createBiquadFilter() { return this.node(); }
    source() {
      const source = this.node();
      source.stops = [];
      source.start = time => { source.startAt = time; };
      source.stop = (time = this.currentTime) => { source.stops.push(time); };
      source.finish = () => source.onended?.();
      this.sources.push(source);
      return source;
    }
    createOscillator() { return this.source(); }
    createBufferSource() { return this.source(); }
    createBuffer(channels, length) { this.buffers++; return { getChannelData: () => new Float32Array(length) }; }
    resume() {
      this.resumes++;
      if (options.resume) return options.resume(this);
      this.state = 'running';
      this.dispatchEvent(new Event('statechange'));
      return Promise.resolve();
    }
    close() { this.closes++; this.state = 'closed'; this.dispatchEvent(new Event('statechange')); return Promise.resolve(); }
  }
  const globals = {
    document, window, AudioContext, webkitAudioContext: undefined,
    localStorage: {
      getItem(key) { if (options.storageThrows) throw new Error('storage blocked'); return storage.get(key) ?? null; },
      setItem(key, value) { if (options.storageThrows) throw new Error('storage blocked'); storage.set(key, value); },
    },
  };
  const descriptors = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  t.after(() => {
    for (const audio of controllers) audio.dispose();
    for (const key of Object.keys(globals)) {
      if (descriptors[key]) Object.defineProperty(globalThis, key, descriptors[key]);
      else delete globalThis[key];
    }
  });
  return { document, window, contexts, storage, create() { const audio = createAudio(); controllers.push(audio); return audio; } };
}

test('audio creates no context or queued playback before explicit unlock', async t => {
  const f = fixture(t);
  const audio = f.create();
  assert.equal(audio.play('menu'), false);
  assert.equal(audio.play({ type: 'shot', weapon: 'brick' }), false);
  audio.setMuted(false);
  assert.equal(f.contexts.length, 0);
  assert.equal(audio.snapshot().contextState, 'locked');
  assert.equal(await audio.unlock(), true);
  const context = f.contexts[0];
  assert.equal(context.resumes, 1);
  assert.equal(context.sources.length, 0, 'discarded events never replay after unlock');
  assert.equal(audio.play('ui'), true);
  assert.equal(audio.snapshot().played, 1);
  assert.equal(audio.snapshot().dropped, 2);
  await audio.unlock();
  assert.equal(f.contexts.length, 1);
  assert.equal(context.resumes, 1);
});

test('mute persists, cuts active and scheduled voices immediately, and never replays them', async t => {
  const f = fixture(t, { muted: true });
  const audio = f.create();
  assert.equal(audio.muted, true);
  await audio.unlock();
  const context = f.contexts[0];
  assert.equal(audio.play('victory'), false);
  assert.equal(context.sources.length, 0);
  audio.setMuted(false);
  assert.equal(f.storage.get(STORAGE_KEY), 'false');
  audio.play('victory');
  assert.ok(context.sources.some(source => source.startAt > context.currentTime));
  assert.ok(audio.snapshot().activeVoices > 0);
  audio.setMuted(true);
  assert.equal(context.nodes[0].gain.value, 0, 'master output is silent immediately');
  assert.equal(audio.snapshot().activeVoices, 0);
  for (const source of context.sources) {
    assert.equal(source.stops.at(-1), context.currentTime);
    assert.equal(source.connections.size, 0);
    assert.equal(source.onended, null);
  }
  assert.equal(f.storage.get(STORAGE_KEY), 'true');
  assert.equal(f.create().muted, true, 'a new controller reads the persisted choice');
  const sources = context.sources.length;
  audio.setMuted(false);
  assert.equal(context.sources.length, sources);
  assert.equal(audio.snapshot().activeVoices, 0);
});

test('supported cues have cooldowns, bounded polyphony and finite lifetimes with natural cleanup', async t => {
  const f = fixture(t);
  const audio = f.create();
  await audio.unlock();
  const context = f.contexts[0];
  assert.equal(audio.play('menu'), true);
  assert.equal(audio.play('ui'), false, 'aliases share the same cooldown');
  assert.equal(audio.play('unknown'), false);
  const shot = Object.freeze({ type: 'shot', weapon: 'brick', id: 123 });
  assert.equal(audio.play(shot), true);
  assert.equal(audio.play(shot), false);
  context.currentTime = 0.2;
  assert.equal(audio.play(shot), true, 'cooldown is temporary, not an event queue');
  for (const type of ['roomJoin', 'roomLeave', 'ready', 'start', 'turn', 'countdown', 'jump', 'damage', 'eliminate', 'pickup', 'consume', 'victory']) {
    context.currentTime += 0.2;
    assert.equal(audio.play({ type }), true);
  }
  for (const weapon of ['brick', 'chair', 'firecracker', 'pistol', 'stick', 'knife', 'drum', 'flag', 'barrier', 'bottle', 'tire']) {
    context.currentTime += 0.2;
    assert.equal(audio.play({ type: 'shot', weapon }), true);
    assert.equal(audio.play({ type: 'impact', weapon }), true);
    assert.ok(audio.snapshot().activeVoices <= 16);
  }
  assert.equal(context.buffers, 1, 'procedural noise is reused, not allocated per impact');
  for (const source of context.sources) {
    assert.ok(Number.isFinite(source.startAt));
    assert.ok(source.stops[0] > source.startAt && source.stops[0] - source.startAt < 1);
    source.finish();
    assert.equal(source.connections.size, 0);
  }
  assert.equal(audio.snapshot().activeVoices, 0);
  assert.ok(context.nodes.slice(1).every(node => node.connections.size === 0), 'filters and envelopes are released too');
});

test('blur, hidden pages and interrupted contexts stop effects without replay on return', async t => {
  const f = fixture(t);
  const audio = f.create();
  await audio.unlock();
  const context = f.contexts[0];
  audio.play('victory');
  f.window.dispatchEvent(new Event('blur'));
  assert.equal(audio.snapshot().activeVoices, 0);
  assert.equal(audio.play('turn'), false);
  f.window.dispatchEvent(new Event('focus'));
  assert.equal(audio.snapshot().activeVoices, 0);
  assert.equal(audio.play('victory'), true);
  f.document.hidden = true;
  f.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(audio.snapshot().activeVoices, 0);
  assert.equal(await audio.unlock(), false);
  assert.equal(audio.play('roomJoin'), false);
  f.document.hidden = false;
  f.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(audio.snapshot().activeVoices, 0);
  assert.equal(audio.play('start'), true);
  context.state = 'interrupted';
  context.dispatchEvent(new Event('statechange'));
  assert.equal(audio.snapshot().activeVoices, 0);
  assert.equal(audio.snapshot().audible, false);
  assert.equal(await audio.unlock(), true);
  assert.equal(audio.snapshot().activeVoices, 0);
});

test('dispose closes once, disconnects voices and removes all listeners permanently', async t => {
  const f = fixture(t);
  const audio = f.create();
  await audio.unlock();
  const context = f.contexts[0];
  audio.play({ type: 'impact', weapon: 'firecracker' });
  audio.dispose();
  audio.dispose();
  assert.equal(context.closes, 1);
  assert.equal(context.listenerCount + f.document.listenerCount + f.window.listenerCount, 0);
  assert.ok(context.nodes.every(node => node.connections.size === 0));
  assert.equal(audio.snapshot().disposed, true);
  assert.equal(audio.snapshot().activeVoices, 0);
  assert.equal(audio.play('menu'), false);
  assert.equal(await audio.unlock(), false);
  assert.equal(f.contexts.length, 1);
});

test('failed unlock and blocked storage degrade silently and a later gesture can retry', async t => {
  let attempts = 0;
  const f = fixture(t, { storageThrows: true, resume: context => {
    if (++attempts === 1) return Promise.reject(new Error('gesture required'));
    context.state = 'running';
    return Promise.resolve();
  } });
  const audio = f.create();
  audio.setMuted(true);
  audio.setMuted(false);
  assert.equal(await audio.unlock(), false);
  assert.equal(audio.play('menu'), false);
  assert.equal(await audio.unlock(), true);
  assert.equal(f.contexts.length, 1);
  assert.equal(f.contexts[0].sources.length, 0);
  assert.equal(audio.play('menu'), true);
  audio.dispose();
  globalThis.AudioContext = undefined;
  const unavailable = f.create();
  assert.equal(await unavailable.unlock(), false);
  assert.equal(unavailable.play('menu'), false);
});

test('disposing during a pending unlock cannot revive audio when resume completes', async t => {
  let complete;
  const f = fixture(t, { resume: () => new Promise(resolve => { complete = resolve; }) });
  const audio = f.create();
  const pending = audio.unlock();
  assert.equal(audio.play('menu'), false);
  audio.dispose();
  complete();
  assert.equal(await pending, false);
  assert.equal(audio.snapshot().unlocked, false);
  assert.equal(f.contexts[0].sources.length, 0);
  assert.equal(f.contexts[0].closes, 1);
});
