const STORAGE_KEY = 'guerras-bravas-sound-muted';
const MASTER_VOLUME = 0.45;
const MAX_VOICES = 16;

const chimes = {
  menu:      { notes: [620], beat: 0.055, gain: 0.055 },
  roomJoin:  { notes: [392, 587], beat: 0.085, gain: 0.075 },
  roomLeave: { notes: [494, 330], beat: 0.085, gain: 0.065 },
  ready:     { notes: [523, 784], beat: 0.065, gain: 0.07 },
  start:     { notes: [392, 523, 784], beat: 0.085, gain: 0.09 },
  turn:      { notes: [659, 880], beat: 0.09, gain: 0.075 },
  countdown: { notes: [1047], beat: 0.08, gain: 0.10 },
  pickup:    { notes: [660, 880, 1100], beat: 0.05, gain: 0.065 },
  consume:   { notes: [440, 660], beat: 0.075, gain: 0.065 },
  eliminate: { notes: [330, 247, 165], beat: 0.09, gain: 0.065 },
  victory:   { notes: [392, 523, 659, 784, 1047], beat: 0.095, gain: 0.09 },
};

// Cartoon materials: short swishes, plastic/wood clacks, glass pings and rubber thumps.
const weapons = {
  brick:       { pitch: 240, end: 100, band: 900, duration: 0.14, wave: 'triangle' },
  chair:       { pitch: 370, end: 160, band: 1500, duration: 0.13, wave: 'triangle' },
  firecracker: { pitch: 260, end: 65, band: 3100, duration: 0.16, wave: 'triangle' },
  pistol:      { pitch: 190, end: 50, band: 2200, duration: 0.075, wave: 'triangle' },
  stick:       { pitch: 300, end: 140, band: 1100, duration: 0.11, wave: 'triangle' },
  knife:       { pitch: 1100, end: 580, band: 2600, duration: 0.09, wave: 'sine' },
  drum:        { pitch: 170, end: 65, band: 500, duration: 0.22, wave: 'sine' },
  flag:        { pitch: 550, end: 740, band: 700, duration: 0.18, wave: 'sine' },
  barrier:     { pitch: 150, end: 60, band: 800, duration: 0.16, wave: 'triangle' },
  bottle:      { pitch: 1200, end: 850, band: 1900, duration: 0.12, wave: 'sine' },
  tire:        { pitch: 280, end: 85, band: 420, duration: 0.21, wave: 'sine' },
};

const cooldowns = {
  menu: 0.07, roomJoin: 0.12, roomLeave: 0.12, ready: 0.15, start: 0.8,
  turn: 0.5, countdown: 0.2, jump: 0.12, shot: 0.08, impact: 0.06, damage: 0.08,
  eliminate: 0.12, pickup: 0.12, consume: 0.2, victory: 1,
};

export function createAudio() {
  const page = globalThis.document;
  const window = globalThis.window;
  const voices = new Set();
  const lastPlayed = new Map();
  let context, master, noiseBuffer;
  let muted = false, unlocked = false, focused = true, disposed = false;
  let played = 0, dropped = 0;
  try { muted = globalThis.localStorage?.getItem(STORAGE_KEY) === 'true'; } catch {}

  function audible() {
    return !disposed && unlocked && context?.state === 'running' && !muted && focused && !page?.hidden;
  }

  function release(voice) {
    if (!voices.delete(voice)) return;
    voice.source.onended = null;
    for (const node of voice.nodes) node.disconnect();
  }

  function stop(voice) {
    try { voice.source.stop(); } catch {}
    release(voice);
  }

  function updateOutput() {
    if (!context) return;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setValueAtTime(audible() ? MASTER_VOLUME : 0, context.currentTime);
    if (audible()) return;
    for (const voice of voices) stop(voice);
    lastPlayed.clear();
  }

  async function unlock() {
    if (disposed || page?.hidden) return false;
    if (!context) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return false;
      try {
        context = new Audio();
        master = context.createGain();
        master.gain.value = 0;
        master.connect(context.destination);
        context.addEventListener('statechange', updateOutput);
      } catch {
        context?.close().catch(() => {});
        context = master = undefined;
        return false;
      }
    }
    const current = context;
    try {
      if (current.state === 'suspended' || current.state === 'interrupted') await current.resume();
    } catch { return false; }
    if (disposed || context !== current) return false;
    unlocked = current.state === 'running';
    updateOutput();
    return unlocked;
  }

  function setMuted(value) {
    if (disposed) return;
    muted = Boolean(value);
    try { globalThis.localStorage?.setItem(STORAGE_KEY, String(muted)); } catch {}
    updateOutput();
  }

  function sound(source, output, level, duration, start) {
    while (voices.size >= MAX_VOICES) stop(voices.values().next().value);
    const gain = context.createGain();
    output.connect(gain).connect(master);
    const voice = { source, nodes: source === output ? [source, gain] : [source, output, gain] };
    voices.add(voice);
    source.onended = () => release(voice);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.gain.linearRampToValueAtTime(0, start + duration + 0.005);
    source.start(start);
    source.stop(start + duration + 0.01);
  }

  function tone(wave, from, to, level, duration, delay = 0) {
    const start = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = wave;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + duration * 0.8);
    sound(source, source, level, duration, start);
  }

  function noise(from, to, level, duration) {
    if (!noiseBuffer) {
      noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.5), context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const start = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.7;
    band.frequency.setValueAtTime(from, start);
    band.frequency.exponentialRampToValueAtTime(to, start + duration);
    source.connect(band);
    sound(source, band, level, duration, start);
  }

  function weaponSound(type, weapon) {
    const profile = Object.hasOwn(weapons, weapon) ? weapons[weapon] : weapons.brick;
    const hit = type === 'impact';
    const { pitch, end, band, duration, wave } = profile;
    tone(wave, pitch * (hit ? 0.75 : 1), end * (hit ? 0.6 : 1), weapon === 'flag' ? 0.025 : 0.085, duration);
    noise(band, band * (hit ? 0.35 : 0.7), hit ? 0.055 : 0.025, duration * 0.8);
    if (weapon === 'drum') tone('sine', pitch * 1.2, end, 0.075, duration, 0.075);
    if (weapon === 'chair' || weapon === 'bottle') tone('sine', pitch * 1.6, pitch, 0.035, duration * 0.8, 0.025);
    if (weapon === 'firecracker') noise(3800, 420, hit ? 0.12 : 0.04, hit ? 0.28 : 0.13);
  }

  function play(eventOrType) {
    let type = typeof eventOrType === 'string' ? eventOrType : eventOrType?.type;
    if (type === 'ui') type = 'menu';
    if (!audible() || !Object.hasOwn(cooldowns, type)) { dropped++; return false; }
    const weapon = eventOrType?.weapon;
    const key = type === 'shot' || type === 'impact' ? `${type}:${Object.hasOwn(weapons, weapon) ? weapon : 'brick'}` : type;
    const now = context.currentTime;
    if (now - (lastPlayed.get(key) ?? -Infinity) < cooldowns[type]) { dropped++; return false; }
    lastPlayed.set(key, now);
    played++;
    if (Object.hasOwn(chimes, type)) {
      const { notes, beat, gain } = chimes[type];
      notes.forEach((pitch, index) => tone('sine', pitch, pitch, gain, beat * 1.6, index * beat));
    } else if (type === 'shot' || type === 'impact') {
      weaponSound(type, weapon);
    } else if (type === 'jump') {
      tone('sine', 220, 540, 0.065, 0.14);
      noise(600, 1000, 0.02, 0.08);
    } else if (type === 'damage') {
      tone('triangle', 130, 55, 0.075, 0.12);
      noise(750, 240, 0.035, 0.075);
    }
    return true;
  }

  function blur() { focused = false; updateOutput(); }
  function focus() { focused = true; updateOutput(); }

  function dispose() {
    if (disposed) return;
    disposed = true;
    updateOutput();
    page?.removeEventListener('visibilitychange', updateOutput);
    window?.removeEventListener('blur', blur);
    window?.removeEventListener('focus', focus);
    if (context) {
      context.removeEventListener('statechange', updateOutput);
      master.disconnect();
      context.close().catch(() => {});
    }
    context = master = noiseBuffer = undefined;
    unlocked = false;
    lastPlayed.clear();
  }

  function snapshot() {
    return { muted, unlocked, audible: Boolean(audible()), contextState: context?.state ?? (disposed ? 'closed' : 'locked'),
      activeVoices: voices.size, played, dropped, disposed };
  }

  page?.addEventListener('visibilitychange', updateOutput);
  window?.addEventListener('blur', blur);
  window?.addEventListener('focus', focus);
  return { unlock, play, setMuted, get muted() { return muted; }, dispose, snapshot };
}
