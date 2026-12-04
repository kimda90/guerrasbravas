import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createMultiplayer } from '../src/multiplayer.js';

const flush = () => new Promise(resolve => setImmediate(resolve));

function roomNetwork(t) {
  const peers = new Map(), clients = [];
  let nextId = 0;
  class TestPeer extends EventEmitter {
    constructor(id = `guest-${++nextId}`, options = {}) {
      super();
      this.id = id;
      this.options = options;
      this.links = new Map();
      this.dials = [];
      if (peers.has(id)) queueMicrotask(() => this.emit('error', { type: 'unavailable-id' }));
      else { peers.set(id, this); queueMicrotask(() => { if (!this.destroyed) this.emit('open'); }); }
    }
    connect(id, options) {
      const remote = peers.get(id);
      if (!remote) {
        queueMicrotask(() => this.emit('error', { type: 'peer-unavailable' }));
        return Object.assign(new EventEmitter(), { peer: id, close() {}, open: false });
      }
      const a = new EventEmitter(), b = new EventEmitter();
      for (const [link, other, owner, target] of [[a, b, this, id], [b, a, remote, this.id]]) {
        Object.assign(link, { peer: target, label: options.label, metadata: structuredClone(options.metadata), sent: [], dataChannel: { bufferedAmount: 0 } });
        link.send = packet => {
          const copy = structuredClone(packet);
          link.sent.push(copy);
          const deliver = () => { if (other.open) other.emit('data', copy); };
          if (link.hold) link.hold.push(deliver); else queueMicrotask(deliver);
        };
        link.close = () => queueMicrotask(() => {
          if (!link.open) return;
          link.open = other.open = false;
          link.emit('close'); other.emit('close');
        });
        owner.links.set(target, link);
      }
      queueMicrotask(() => {
        remote.emit('connection', b);
        a.open = b.open = true;
        a.emit('open'); b.emit('open');
      });
      return a;
    }
    call(id, stream, { metadata }) {
      const a = new EventEmitter(), b = new EventEmitter();
      const dial = { a, b, id, closed: false, answered: false };
      this.dials.push(dial);
      a.peer = id; b.peer = this.id;
      a.metadata = b.metadata = structuredClone(metadata);
      a.close = b.close = () => {
        if (dial.closed) return;
        dial.closed = true;
        queueMicrotask(() => { a.emit('close'); b.emit('close'); });
      };
      b.answer = reply => {
        dial.answered = true;
        queueMicrotask(() => { if (!dial.closed) { b.emit('stream', stream); a.emit('stream', reply); } });
      };
      queueMicrotask(() => { if (!dial.closed) peers.get(id)?.emit('call', b); });
      return a;
    }
    destroy() {
      this.destroyed = true;
      for (const link of this.links.values()) link.close();
      if (peers.get(this.id) === this) peers.delete(this.id);
    }
  }
  function player(options = {}) {
    const log = Object.fromEntries(['start', 'input', 'frame', 'gone', 'reset', 'voiceStream', 'voiceReset', 'voiceError'].map(key => [key, []]));
    const events = Object.fromEntries(Object.entries(log).map(([key, list]) => [key, (...args) => list.push(args)]));
    events.status = (message, code) => Object.assign(log, { message, code });
    events.lobby = () => {};
    const net = createMultiplayer(events, TestPeer, options);
    clients.push(net);
    return { net, log };
  }
  t.after(() => { for (const client of clients) client.leave(); });
  return { player, peers, TestPeer };
}

async function readyRoom(t, size = 3) {
  const network = roomNetwork(t);
  const members = Array.from({ length: size }, () => network.player());
  const [host, guest, third] = members;
  host.net.host();
  await flush();
  for (const member of members.slice(1)) member.net.join(host.net.roomCode);
  await flush();
  for (const member of members) member.net.setReady(true);
  await flush();
  return { ...network, members, host, guest, third };
}

test('a room assigns unique teams, arbitrates concurrent claims, and requires everyone to be ready', async t => {
  const { members, host, guest, third, peers, player } = await readyRoom(t, 4);
  assert.deepEqual(host.net.players.map(player => player.teamId), [0, 1, 2, 3]);
  assert.deepEqual(guest.net.players, host.net.players);
  assert.equal(guest.net.startMatch(), false);
  assert.equal(host.net.snapshot().canStart, true);
  host.net.selectTeam(null);
  assert.equal(host.net.snapshot().canStart, false);
  guest.net.selectTeam(0);
  third.net.selectTeam(0);
  await flush();
  assert.equal(host.net.players[1].teamId, 0);
  assert.equal(host.net.players[1].ready, false);
  assert.equal(host.net.players[2].teamId, 2);
  assert.match(third.log.message, /ya está elegido/);
  assert.equal(host.net.setReady(true), false, 'an unselected player cannot ready');
  host.net.selectTeam(1);
  for (const member of members) member.net.setReady(true);
  await flush();
  const extra = player();
  extra.net.join(host.net.roomCode);
  await flush();
  assert.equal(extra.net.connected, false);
  assert.match(extra.log.message, /llena/);
  assert.equal(host.net.startMatch(), true);
  await flush();
  assert.equal(guest.net.selectTeam(null), false);
  assert.equal(guest.net.setReady(false), false);
  assert.equal(host.log.start[0][1], 1);
  assert.deepEqual(guest.log.start[0], host.log.start[0]);
  const uplink = peers.get(guest.net.id).links.get(host.net.id);
  uplink.send({ type: 'team', teamId: 2, id: host.net.id });
  await flush();
  assert.equal(host.net.players[0].teamId, 1);
});

test('inputs are bounded and authenticated by connection; sequences, rounds and frame backpressure reject stale work', async t => {
  const { host, guest, peers, player } = await readyRoom(t, 2);
  host.net.startMatch();
  await flush();
  const uplink = peers.get(guest.net.id).links.get(host.net.id);
  const downlink = peers.get(host.net.id).links.get(guest.net.id);
  const commands = [
    { type: 'move', turn: 2, direction: -1 }, { type: 'jump', turn: 2 },
    { type: 'aim', turn: 2, angle: 138, power: 60 }, { type: 'fire', turn: 2, angle: 138, power: 60, weapon: 'chair' },
    { type: 'weapon', turn: 2, id: 'pistol' }, { type: 'unit', turn: 2, id: 15 },
    { type: 'consume', turn: 2, id: 'bag' }, { type: 'skip', turn: 2 },
  ];
  commands.forEach((command, index) => assert.equal(guest.net.sendInput(command), index + 1));
  await flush();
  assert.deepEqual(host.log.input, commands.map((command, index) => [guest.net.id, command, index + 1]));
  const first = uplink.sent.find(packet => packet.type === 'input');
  const invalid = [
    { type: 'move', turn: 2, direction: 2 }, { type: 'aim', turn: 2, angle: NaN, power: 50 },
    { type: 'aim', turn: 2, angle: 271, power: 50 }, { type: 'fire', turn: 2, angle: 0, power: Infinity, weapon: 'chair' },
    { type: 'fire', turn: 2, angle: 0, power: -1, weapon: 'chair' }, { type: 'weapon', turn: 2, id: 'other' },
    { type: 'unit', turn: 2, id: 16 }, { type: 'consume', turn: 2, id: 'pistol' },
    { type: 'skip', turn: 1.5 }, { type: 'skip', turn: -1 }, { type: 'skip', turn: 2, extra: 'x'.repeat(1000) },
  ];
  for (const command of invalid) {
    assert.equal(guest.net.sendInput(command), null);
    uplink.send({ type: 'input', round: 1, seq: 100, command });
  }
  uplink.send(first);
  uplink.send({ ...first, seq: 100, round: 0 });
  uplink.send({ ...first, seq: 100, id: host.net.id, command: { type: 'skip', turn: 999 } });
  await flush();
  assert.equal(host.log.input.length, commands.length + 1);
  assert.deepEqual(host.log.input.at(-1), [guest.net.id, { type: 'skip', turn: 999 }, 100], 'turn ownership belongs to the game, sender identity never comes from the packet');
  const frame = { turn: 2, units: [{ x: 4, y: 16 }], acks: { [guest.net.id]: 100 } };
  downlink.dataChannel.bufferedAmount = 1;
  assert.equal(guest.net.broadcastFrame(frame), false);
  host.net.broadcastFrame(frame);
  await flush();
  assert.equal(guest.log.frame.length, 0);
  downlink.dataChannel.bufferedAmount = 0;
  host.net.broadcastFrame(frame);
  await flush();
  const oldFrame = downlink.sent.find(packet => packet.type === 'frame');
  downlink.send(oldFrame);
  await flush();
  assert.deepEqual(guest.log.frame, [[frame]]);
  const late = player(); late.net.join(host.net.roomCode);
  await flush();
  assert.match(late.log.message, /ya empezó/);
  host.net.endMatch();
  await flush();
  assert.equal(host.net.startMatch(), false, 'a rematch needs fresh readiness');
  host.net.setReady(true); guest.net.setReady(true);
  await flush();
  host.net.startMatch();
  await flush();
  uplink.send(first); downlink.send(oldFrame);
  assert.equal(guest.net.sendInput({ type: 'jump', turn: 0 }), 1);
  await flush();
  assert.equal(host.log.input.length, commands.length + 2);
  assert.equal(guest.log.frame.length, 1);
  assert.equal(host.net.round, 2);
});

test('names cannot impersonate another connection and departures preserve the host until it leaves', async t => {
  const { host, guest, third, peers } = await readyRoom(t);
  host.net.setName('Host');
  assert.equal(guest.net.setName('  Ana\u202e  '), 'Ana');
  await flush();
  const uplink = peers.get(guest.net.id).links.get(host.net.id);
  uplink.send({ type: 'name', id: host.net.id, name: 'Lau' });
  uplink.send({ type: 'name', name: 'x'.repeat(25) });
  await flush();
  assert.equal(host.net.players[0].name, 'Host');
  assert.equal(host.net.players[1].name, 'Lau');
  host.net.startMatch();
  await flush();
  const departed = guest.net.id;
  guest.net.leave();
  await flush();
  assert.deepEqual(host.log.gone, [[departed]]);
  assert.deepEqual(third.log.gone, [[departed]]);
  assert.equal(host.net.roundActive, true);
  host.net.leave();
  await flush();
  assert.equal(third.net.connected, false);
  assert.equal(third.net.snapshot().connecting, false);
  assert.match(third.log.message, /anfitrión cerró/);
  assert.equal(third.log.reset.length, 1);
  assert.equal(third.log.voiceReset.length, 1);
});

test('room collisions, unavailable rooms and incompatible channels fail clearly and preserve existing rooms', async t => {
  const { host, guest, peers, TestPeer, player } = await readyRoom(t, 2);
  const options = { host: '127.0.0.1', port: 9000, secure: false };
  const local = player(options); local.net.host();
  await flush();
  assert.deepEqual(peers.get(local.net.id).options, options);
  const prefix = 'guerras-bravas-v6-';
  assert.ok(host.net.id.startsWith(prefix));
  t.mock.method(crypto, 'randomUUID', () => `${host.net.roomCode.toLowerCase()}00-0000-0000-0000-000000000000`);
  const collision = player(); collision.net.host();
  await flush();
  assert.equal(collision.net.connected, false);
  assert.match(collision.log.message, /ya está en uso/);
  assert.equal(host.net.connected, true);
  const absent = player(); absent.net.join('ZZZZZZ');
  await flush();
  assert.match(absent.log.message, /No se encontró/);
  const old = new TestPeer().connect(host.net.id, { label: 'carrera-v6' });
  await flush();
  assert.equal(old.open, false);
  assert.equal(host.net.players.length, 2);
  peers.get(guest.net.id).emit('disconnected');
  await flush();
  assert.equal(guest.net.connected, false);
  assert.match(guest.log.message, /Se perdió/);
});

test('connection setup and silent established links time out without leaving the UI connecting forever', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 0 });
  class SilentPeer extends EventEmitter { constructor(id) { super(); this.id = id; } destroy() { this.destroyed = true; } }
  const opening = createMultiplayer({}, SilentPeer);
  opening.host();
  assert.equal(opening.snapshot().connecting, true);
  t.mock.timers.tick(15_000);
  assert.equal(opening.snapshot().connecting, false);
  assert.match(opening.snapshot().message, /tardó demasiado/);
  opening.leave();
  const { host, guest, peers } = await readyRoom(t, 2);
  const up = peers.get(guest.net.id).links.get(host.net.id);
  const down = peers.get(host.net.id).links.get(guest.net.id);
  up.hold = []; down.hold = [];
  t.mock.timers.tick(20_000);
  await flush();
  assert.equal(guest.net.connected, false);
  assert.equal(host.net.players.length, 1);
  assert.equal(host.log.gone.length, 1);
});

function mic() {
  const track = { kind: 'audio', readyState: 'live', stop() { assert.fail('Networking must not stop caller-owned tracks'); } };
  return { getTracks: () => [track] };
}

test('voice waits for both consent rosters, connects guests directly and closes on opt-out or leave', async t => {
  const { host, guest, third, peers } = await readyRoom(t);
  const a = guest.net.id, b = third.net.id;
  const micA = mic(), micB = mic();
  const downlink = peers.get(host.net.id).links.get(b);
  downlink.hold = [];
  assert.equal(guest.net.setVoiceStream(micA), true);
  assert.equal(third.net.setVoiceStream(micB), true);
  await flush();
  const outgoing = () => [...peers.values()].flatMap(peer => peer.dials);
  assert.equal(outgoing().length, 0, 'wait for the receiver to acknowledge both consent keys');
  for (const deliver of downlink.hold) deliver();
  downlink.hold = null;
  await flush();
  assert.deepEqual(host.net.voiceMembers, [a, b]);
  assert.deepEqual(guest.log.voiceStream, [[b, micB]]);
  assert.deepEqual(third.log.voiceStream, [[a, micA]]);
  assert.deepEqual(host.log.voiceStream, []);
  assert.equal(outgoing().length, 1);
  third.net.setVoiceStream(null);
  await flush();
  assert.equal(outgoing()[0].closed, true);
  assert.deepEqual(guest.log.voiceStream.at(-1), [b, null]);
  third.net.setVoiceStream(mic());
  await flush();
  assert.equal(outgoing().length, 2);
  const secondCall = outgoing()[1];
  guest.net.leave();
  await flush();
  assert.equal(secondCall.closed, true);
  assert.equal(guest.log.voiceReset.length, 1);
  assert.equal(guest.net.setVoiceStream(micA), false);
});

test('foreign or stale media offers and spoofed consent cannot attach audio to another member', async t => {
  const { host, guest, third, peers, TestPeer } = await readyRoom(t);
  guest.net.setVoiceStream(mic()); third.net.setVoiceStream(mic());
  await flush();
  const caller = peers.get(guest.net.id), first = caller.dials[0];
  const metadata = first.b.metadata;
  const outsider = new TestPeer('aaa-outsider');
  outsider.call(third.net.id, mic(), { metadata });
  caller.call(third.net.id, mic(), { metadata: { ...metadata, room: 'ZZZZZZ' } });
  await flush();
  assert.ok(outsider.dials[0].closed && !outsider.dials[0].answered);
  assert.ok(caller.dials[1].closed && !caller.dials[1].answered);
  first.a.emit('error', { type: 'negotiation-failed' });
  caller.emit('error', { type: 'webrtc' });
  await flush();
  assert.equal(guest.net.connected, true);
  assert.deepEqual(guest.log.voiceError, [[third.net.id]]);
  third.net.setVoiceStream(null); third.net.setVoiceStream(mic());
  await flush();
  caller.call(third.net.id, mic(), { metadata });
  await flush();
  assert.ok(caller.dials.at(-1).closed && !caller.dials.at(-1).answered);
  caller.links.get(host.net.id).send({ type: 'voiceState', id: third.net.id, key: null });
  await flush();
  assert.deepEqual(host.net.voiceMembers, [third.net.id]);
  assert.equal(host.net.setVoiceStream({ getTracks: () => [{ kind: 'video', readyState: 'live' }] }), false);
});

test('lobby chat authenticates senders, bounds history, synchronizes new members and clears on leaving', async t => {
  const { host, guest, peers, player } = await readyRoom(t, 2);
  host.net.setName('Host');
  guest.net.setName('Invitado');
  await flush();
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  assert.equal(host.net.sendChat('  Hola  '), true);
  assert.equal(host.net.sendChat('spam'), false);
  assert.equal(guest.net.sendChat('   '), false);
  assert.equal(guest.net.sendChat('x'.repeat(241)), false);
  const up = peers.get(guest.net.id).links.get(host.net.id);
  up.send({ type: 'chatSend', sender: host.net.id, name: 'Host', text: '<b>Hola</b>' });
  up.send({ type: 'chatSend', text: 'spam' });
  up.send({ type: 'chatSend', text: 'x'.repeat(241) });
  up.send({ type: 'chatMessage', entry: { id: 99, sender: host.net.id, name: 'Host', spectator: false, text: 'fake' } });
  await flush();
  assert.deepEqual(host.net.snapshot().chat.map(({ sender, name, text }) => ({ sender, name, text })), [
    { sender: host.net.id, name: 'Host', text: 'Hola' },
    { sender: guest.net.id, name: 'Invitado', text: '<b>Hola</b>' },
  ]);
  assert.deepEqual(guest.net.snapshot().chat, host.net.snapshot().chat);
  for (let i = 0; i < 42; i++) {
    now += 400;
    assert.equal(host.net.sendChat('mensaje ' + i), true);
  }
  await flush();
  assert.equal(host.net.snapshot().chat.length, 40);
  const third = player();
  third.net.setName('Tercero');
  third.net.join(host.net.roomCode);
  await flush();
  assert.deepEqual(third.net.players.map(member => member.teamId), [0, 1, 2]);
  assert.deepEqual(third.net.snapshot().chat, host.net.snapshot().chat);
  third.net.setReady(true);
  await flush();
  assert.equal(host.net.startMatch(), true);
  await flush();
  assert.equal(third.net.roundActive, true);
  assert.equal(third.log.start[0][0].length, 3);
  assert.equal(third.net.sendChat('durante partida'), false);
  up.send({ type: 'chatSend', text: 'durante partida' });
  await flush();
  assert.equal(host.net.snapshot().chat.at(-1).text, 'mensaje 41');
  host.net.endMatch();
  await flush();
  const watcher = player();
  watcher.net.setName('Tribuna');
  watcher.net.join(host.net.roomCode, true);
  await flush();
  assert.deepEqual(watcher.net.snapshot().chat, host.net.snapshot().chat);
  assert.equal(watcher.net.sendChat('Revancha'), true);
  await flush();
  assert.equal(host.net.snapshot().chat.at(-1).spectator, true);
  assert.equal(guest.net.snapshot().chat.at(-1).text, 'Revancha');
  watcher.net.leave();
  await flush();
  assert.deepEqual(watcher.net.snapshot().chat, []);
  host.net.leave();
  await flush();
  assert.deepEqual(guest.net.snapshot().chat, []);
  assert.deepEqual(third.net.snapshot().chat, []);
});

test('spectators can watch, chat, and stay for a rematch without participating in gameplay', async t => {
  const { host, guest, peers, player } = await readyRoom(t, 2);
  const early = player();
  early.net.join(host.net.roomCode, true);
  await flush();
  assert.equal(early.net.isSpectator, true);
  assert.equal(early.net.selectTeam(2), false);
  assert.equal(early.net.setReady(true), false);
  assert.equal(host.net.snapshot().canStart, true);
  host.net.startMatch();
  await flush();
  const original = host.log.start[0][0];
  assert.equal(original.length, 2);
  assert.deepEqual(early.log.start[0][0], original);
  const late = player();
  late.net.join(host.net.roomCode, true);
  await flush();
  assert.equal(late.net.connected, true);
  assert.equal(late.net.roundActive, true);
  assert.equal(late.net.isSpectator, true);
  assert.deepEqual(late.log.start[0][0], original);
  const frame = { turn: 5, units: [{ id: 0, x: 12, y: 16 }] };
  host.net.broadcastFrame(frame);
  await flush();
  assert.deepEqual(late.log.frame, [[frame]]);
  assert.equal(late.net.sendInput({ type: 'skip', turn: 5 }), null);
  const uplink = peers.get(late.net.id).links.get(host.net.id);
  uplink.send({ type: 'input', round: 1, seq: 1, command: { type: 'skip', turn: 5 } });
  uplink.send({ type: 'team', teamId: 3 });
  uplink.send({ type: 'ready', ready: true });
  await flush();
  assert.deepEqual(host.log.input, []);
  assert.equal(host.net.players.find(member => member.id === late.net.id).teamId, null);
  host.net.setVoiceStream(mic());
  const micLate = mic();
  late.net.setVoiceStream(micLate);
  await flush();
  assert.deepEqual(host.log.voiceStream, [[late.net.id, micLate]]);
  assert.equal(late.log.voiceStream[0][0], host.net.id);
  const lateId = late.net.id;
  late.net.leave();
  await flush();
  assert.deepEqual(host.log.voiceStream.at(-1), [lateId, null]);
  assert.deepEqual(host.log.gone, [], 'spectator departures never forfeit a team');
  assert.equal(host.net.roundActive, true);
  host.net.endMatch();
  await flush();
  assert.equal(early.net.roundActive, false);
  assert.equal(early.net.isSpectator, true);
  host.net.setReady(true); guest.net.setReady(true);
  await flush();
  assert.equal(host.net.startMatch(), true);
  await flush();
  assert.equal(early.log.start.length, 2);
  assert.equal(early.log.start[1][0].length, 2);
});

test('spectator slots are separate and late viewers receive the original roster after a player leaves', async t => {
  const { host, guest, third, player } = await readyRoom(t, 3);
  const watchers = Array.from({ length: 4 }, () => player());
  for (const viewer of watchers) viewer.net.join(host.net.roomCode, true);
  await flush();
  assert.equal(host.net.players.filter(member => member.spectator).length, 4);
  const extra = player(); extra.net.join(host.net.roomCode, true);
  await flush();
  assert.equal(extra.net.connected, false);
  assert.match(extra.log.message, /tribuna.*llena/);
  const fourth = player(); fourth.net.join(host.net.roomCode);
  await flush();
  assert.equal(fourth.net.connected, true);
  fourth.net.setReady(true);
  await flush();
  assert.equal(host.net.startMatch(), true);
  await flush();
  const original = host.log.start[0][0];
  watchers[0].net.leave(); guest.net.leave();
  await flush();
  const late = player(); late.net.join(host.net.roomCode, true);
  await flush();
  assert.equal(late.net.roundActive, true);
  assert.deepEqual(late.log.start[0][0], original, 'departed players still own their original unit IDs');
  assert.equal(late.net.players.filter(member => !member.spectator).length, 3);
});
