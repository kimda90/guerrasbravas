import Peer from 'peerjs';
import { WEAPONS, CONSUMABLES } from './config.js';

const PREFIX = 'guerras-bravas-v6-';
const CHANNEL = 'guerras-bravas-v6';
const MAX_PLAYERS = 4;
const MAX_SPECTATORS = 4;
const CHAT_LIMIT = 40;
const CHAT_LENGTH = 240;
const CHAT_INTERVAL = 400;
const CONNECT_TIMEOUT = 15_000;
const HEARTBEAT = 5_000;
const STALE_TIMEOUT = 20_000;
const weapons = new Set(WEAPONS.map(item => item.id));
const consumables = new Set(CONSUMABLES.map(item => item.id));
const integer = value => Number.isSafeInteger(value) && value >= 0;
const teamId = value => value === null || (Number.isInteger(value) && value >= 0 && value < MAX_PLAYERS);
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
const validVoiceKey = value => typeof value === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(value);

function nameText(value) {
  if (typeof value !== 'string' || value.length > 24) return null;
  return value.replace(/[\p{Cc}\s\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim();
}

function chatText(value) {
  if (typeof value !== 'string' || value.length > CHAT_LENGTH) return null;
  return value.replace(/[\p{Cc}\s\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim() || null;
}

function validChatEntry(entry) {
  return entry && integer(entry.id) && entry.id > 0 && validId(entry.sender)
    && typeof entry.name === 'string' && Boolean(entry.name) && nameText(entry.name) === entry.name
    && typeof entry.spectator === 'boolean' && Boolean(chatText(entry.text)) && chatText(entry.text) === entry.text;
}

function packetFits(packet, limit) {
  if (!packet || typeof packet !== 'object' || Array.isArray(packet)) return false;
  try { return JSON.stringify(packet).length <= limit; } catch { return false; }
}

function commandValue(command) {
  if (!packetFits(command, 512) || !integer(command.turn)) return null;
  const { type, turn } = command;
  const result = { type, turn };
  if (type === 'move' && [-1, 0, 1].includes(command.direction)) result.direction = command.direction;
  else if (type === 'jump' || type === 'skip') { /* No action parameters. */ }
  else if ((type === 'aim' || type === 'fire') && Number.isFinite(command.angle)
    && command.angle >= -90 && command.angle <= 270 && Number.isFinite(command.power)
    && command.power >= 0 && command.power <= 100) {
    result.angle = command.angle;
    result.power = command.power;
    if (type === 'fire') {
      if (!weapons.has(command.weapon)) return null;
      result.weapon = command.weapon;
    }
  } else if (type === 'place' && ['flag', 'barrier'].includes(command.weapon)
    && Number.isFinite(command.x) && Number.isFinite(command.y) && Math.abs(command.x) <= 100 && Math.abs(command.y) <= 100
    && (command.weapon === 'flag' ? [-1, 0, 1].includes(command.tilt ?? 0) : (command.tilt ?? 0) === 0)) {
    result.weapon = command.weapon; result.x = command.x; result.y = command.y;
    if (command.tilt !== undefined) result.tilt = command.tilt;
  } else if (type === 'weapon' && weapons.has(command.id)) result.id = command.id;
  else if (type === 'consume' && consumables.has(command.id)) result.id = command.id;
  else if (type === 'unit' && Number.isInteger(command.id) && command.id >= 0 && command.id < 16) result.id = command.id;
  else return null;
  return Object.keys(command).length === Object.keys(result).length ? result : null;
}

function audioOnly(stream) {
  if (typeof stream?.getTracks !== 'function') return false;
  const tracks = stream.getTracks();
  return Array.isArray(tracks) && tracks.length > 0 && tracks.every(track => track?.kind === 'audio')
    && tracks.some(track => track.readyState === 'live');
}

export function createMultiplayer(events = {}, PeerClient = Peer, peerOptions = {}) {
  const links = new Map(), pending = new Map(), calls = new Map();
  const names = new Map(), teams = new Map(), ready = new Set(), spectators = new Set();
  let matchRoster = [], requestedSpectator = false;
  let chat = [], chatSerial = 0, chatSynced = false;
  const lastChatAt = new Map();
  let peer = null, room = '', hosting = false, connecting = false, active = false, ids = [];
  let round = 0, sequence = 0, inputSequence = 0, localName = '', message = 'Sin conexión';
  let timer = null, openedAt = 0, voiceKeys = new Map(), voiceSupported = false, localStream = null, localKey = null;
  const emit = (event, ...args) => events[event]?.(...args);
  const connected = () => !!peer && !connecting && ids.includes(peer.id);
  const players = () => ids.map((id, index) => ({ id, name: names.get(id) || `Jugador ${index + 1}`,
    spectator: spectators.has(id), teamId: teams.get(id) ?? null, ready: ready.has(id), voice: voiceKeys.has(id) }));
  const playingIds = () => ids.filter(id => !spectators.has(id));
  const canStart = () => {
    const roster = playingIds();
    return hosting && connected() && !active && roster.length >= 2
      && roster.every(id => ready.has(id) && teams.get(id) !== null && teams.has(id))
      && new Set(roster.map(id => teams.get(id))).size === roster.length;
  };
  function status(text) { message = text; emit('status', text, room); }

  function send(link, packet) {
    if (!link?.open) return false;
    try { link.send(packet); return true; } catch { link.close(); return false; }
  }
  function sendAll(packet) { for (const link of links.values()) send(link, packet); }

  function closeCall(id, call, failed = false) {
    if (calls.get(id) !== call) return;
    calls.delete(id);
    call.close();
    emit('voiceStream', id, null);
    if (failed && localStream && voiceKeys.has(id)) emit('voiceError', id);
  }

  function trackCall(call) {
    const id = call.peer;
    calls.set(id, call);
    call.on('stream', stream => {
      if (calls.get(id) !== call) return;
      if (audioOnly(stream)) emit('voiceStream', id, stream);
      else closeCall(id, call, true);
    });
    call.on('close', () => closeCall(id, call));
    call.on('error', error => closeCall(id, call, error?.type !== 'connection-closed'));
  }

  function voiceReady(from, packet) {
    const { to, caller, receiver } = packet;
    if (!validId(from) || !validId(to) || from <= to || !ids.includes(from) || !ids.includes(to)
      || !validVoiceKey(caller) || !validVoiceKey(receiver)
      || voiceKeys.get(to) !== caller || voiceKeys.get(from) !== receiver) return;
    if (to !== peer.id) {
      if (hosting) send(links.get(to), { type: 'voiceReady', from, to, caller, receiver });
      return;
    }
    if (!localStream || localKey !== caller || calls.has(from)) return;
    try {
      const call = !peer.disconnected && peer.call(from, localStream, { metadata: { room, caller, receiver } });
      if (call) trackCall(call);
      else emit('voiceError', from);
    } catch { emit('voiceError', from); }
  }

  function syncVoice(previous) {
    const mine = voiceKeys.get(peer.id);
    for (const [id, call] of calls) {
      if (mine !== localKey || mine !== previous.get(peer.id) || voiceKeys.get(id) !== previous.get(id)) closeCall(id, call);
    }
    if (!localStream || mine !== localKey) return;
    for (const [id, key] of voiceKeys) {
      if (id >= peer.id || (key === previous.get(id) && mine === previous.get(peer.id))) continue;
      // The answerer confirms both consent keys before the caller sends media.
      const packet = { type: 'voiceReady', to: id, caller: key, receiver: mine };
      if (hosting) voiceReady(peer.id, packet);
      else send(links.get(ids[0]), packet);
    }
  }

  function lobby(nextVoiceKeys = voiceKeys) {
    const previous = voiceKeys;
    voiceKeys = nextVoiceKeys;
    if (hosting) sendAll({ type: 'lobby', players: players(), voiceKeys: ids.map(id => voiceKeys.get(id) ?? null), round, active, matchPlayers: active ? matchRoster : [] });
    if (previous !== voiceKeys && peer) syncVoice(previous);
    emit('lobby');
  }

  function acceptChat(sender, value) {
    const text = chatText(value);
    if (!hosting || active || !connected() || !ids.includes(sender) || !text) return false;
    const now = Date.now();
    if (now - (lastChatAt.get(sender) ?? -Infinity) < CHAT_INTERVAL) return false;
    lastChatAt.set(sender, now);
    const member = players().find(player => player.id === sender);
    const entry = { id: ++chatSerial, sender, name: member.name, spectator: member.spectator, text };
    chat.push(entry);
    if (chat.length > CHAT_LIMIT) chat.shift();
    sendAll({ type: 'chatMessage', entry });
    emit('chat');
    return true;
  }

  function voiceState(id, key) {
    if ((voiceKeys.get(id) ?? null) === key) return;
    const next = new Map(voiceKeys);
    if (key) next.set(id, key); else next.delete(id);
    lobby(next);
  }

  function updateTeam(id, next) {
    if (active || !teamId(next) || !ids.includes(id) || spectators.has(id)) return false;
    if (next !== null && ids.some(other => other !== id && teams.get(other) === next)) {
      const text = 'Ese equipo ya está elegido. Elegí otro.';
      if (id === peer.id) status(text); else send(links.get(id), { type: 'notice', message: text });
      return false;
    }
    if (teams.get(id) === next) return true;
    teams.set(id, next);
    ready.delete(id);
    lobby();
    return true;
  }

  function updateReady(id, value) {
    if (active || typeof value !== 'boolean' || !ids.includes(id) || spectators.has(id) || (value && teams.get(id) === null)) return false;
    if (value) ready.add(id); else ready.delete(id);
    lobby();
    return true;
  }

  function leave(text = 'Sin conexión') {
    const old = peer, wasActive = active;
    if (timer !== null) clearInterval(timer);
    timer = null;
    localStream = localKey = null;
    for (const [id, call] of calls) closeCall(id, call);
    voiceKeys.clear();
    voiceSupported = false;
    peer = null;
    room = '';
    ids = [];
    names.clear(); teams.clear(); ready.clear(); spectators.clear();
    chat = []; chatSerial = 0; chatSynced = false; lastChatAt.clear();
    matchRoster = []; requestedSpectator = false;
    for (const link of pending.keys()) link.close();
    pending.clear(); links.clear();
    hosting = connecting = active = false;
    round = sequence = inputSequence = 0;
    old?.destroy();
    emit('voiceReset');
    if (wasActive) emit('reset');
    status(typeof text === 'string' ? text : 'Sin conexión');
    emit('lobby');
  }

  function begin(number, roster = players().filter(player => !player.spectator)) {
    round = number;
    active = true;
    sequence = inputSequence = 0;
    // Preserve the original team-to-unit mapping after players depart.
    matchRoster = roster.map(({ id, name, teamId }) => ({ id, name, teamId }));
    emit('start', matchRoster.map(player => ({ ...player })), round);
    emit('lobby');
  }

  function validLobby(packet, hostId) {
    const roster = packet.players, keys = packet.voiceKeys;
    if (!integer(packet.round) || typeof packet.active !== 'boolean' || !Array.isArray(roster)
      || roster.length < 1 || roster.length > MAX_PLAYERS + MAX_SPECTATORS || !Array.isArray(keys) || keys.length !== roster.length
      || roster[0]?.id !== hostId || !roster.some(player => player?.id === peer.id)
      || new Set(roster.map(player => player?.id)).size !== roster.length) return false;
    const selected = [];
    for (let i = 0; i < roster.length; i++) {
      const player = roster[i], key = keys[i];
      if (!player || !validId(player.id) || !player.name || nameText(player.name) !== player.name
        || typeof player.spectator !== 'boolean' || !teamId(player.teamId) || typeof player.ready !== 'boolean' || typeof player.voice !== 'boolean'
        || (player.ready && player.teamId === null) || (player.spectator && (player.ready || player.teamId !== null))
        || (key !== null && !validVoiceKey(key)) || player.voice !== (key !== null)) return false;
      if (player.teamId !== null) selected.push(player.teamId);
    }
    if (roster[0].spectator || roster.filter(player => player.spectator).length > MAX_SPECTATORS
      || roster.filter(player => !player.spectator).length > MAX_PLAYERS
      || roster.find(player => player.id === peer.id).spectator !== requestedSpectator
      || new Set(selected).size !== selected.length) return false;
    const match = packet.matchPlayers;
    if (!Array.isArray(match)) return false;
    if (!packet.active) return match.length === 0;
    return match.length >= 2 && match.length <= MAX_PLAYERS
      && match[0]?.id === hostId
      && match.every(player => player && validId(player.id) && player.name && nameText(player.name) === player.name
        && player.teamId !== null && teamId(player.teamId))
      && new Set(match.map(player => player.id)).size === match.length
      && new Set(match.map(player => player.teamId)).size === match.length
      && roster.filter(player => !player.spectator).every(player => match.some(entry => entry.id === player.id && entry.teamId === player.teamId));
  }

  function attach(link, owner) {
    let lastInput = 0, lastRound = -1;
    pending.set(link, Date.now());
    function disconnected() {
      pending.delete(link);
      if (peer !== owner || links.get(link.peer) !== link) return;
      links.delete(link.peer);
      if (!hosting) return leave('El anfitrión cerró la sala o perdió la conexión');
      ids = ids.filter(id => id !== link.peer);
      names.delete(link.peer); teams.delete(link.peer); ready.delete(link.peer); lastChatAt.delete(link.peer);
      const wasSpectator = spectators.delete(link.peer);
      if (!wasSpectator) emit('gone', link.peer);
      if (voiceKeys.has(link.peer)) voiceState(link.peer, null); else lobby();
    }
    link.roomDisconnect = disconnected;
    link.on('open', () => {
      pending.delete(link);
      if (peer !== owner) return link.close();
      link.roomSeen = Date.now();
      if (!hosting) return;
      let rejection;
      const spectating = link.metadata?.spectator === true;
      if (link.label !== CHANNEL) rejection = 'Actualizá el juego para unirte';
      else if (!validId(link.peer)) rejection = 'Identificador de conexión inválido';
      else if (active && !spectating) rejection = 'La partida ya empezó. Podés entrar como espectador.';
      else if (spectating && spectators.size >= MAX_SPECTATORS) rejection = 'La tribuna está llena';
      else if (!spectating && playingIds().length >= MAX_PLAYERS) rejection = 'La sala está llena';
      else if (links.has(link.peer)) rejection = 'Ya estás en la sala';
      if (rejection) {
        send(link, { type: 'reject', reason: rejection });
        return link.close({ flush: true });
      }
      links.set(link.peer, link);
      ids.push(link.peer);
      if (spectating) { spectators.add(link.peer); teams.set(link.peer, null); }
      else teams.set(link.peer, [0, 1, 2, 3].find(candidate => ![...teams.values()].includes(candidate)));
      lobby();
      // Reliable delivery preserves roster-before-history ordering.
      send(link, { type: 'chatHistory', entries: chat });
    });
    link.on('close', disconnected);
    link.on('error', () => { disconnected(); link.close(); });
    link.on('data', packet => {
      const limit = packet?.type === 'frame' ? 2_000_000 : !hosting && packet?.type === 'chatHistory' ? 96_000 : 4096;
      if (peer !== owner || links.get(link.peer) !== link || !packetFits(packet, limit)) return;
      link.roomSeen = Date.now();
      if (packet.type === 'ping') { send(link, { type: 'pong' }); return; }
      if (packet.type === 'pong') return;
      if (packet.type === 'voiceReady') { voiceReady(hosting ? link.peer : packet.from, packet); return; }
      if (hosting) {
        if (packet.type === 'voiceState') {
          if (packet.key === null || validVoiceKey(packet.key)) voiceState(link.peer, packet.key);
        } else if (packet.type === 'name') {
          const next = nameText(packet.name);
          if (next !== null) { names.set(link.peer, next); lobby(); }
        } else if (packet.type === 'team') updateTeam(link.peer, packet.teamId);
        else if (packet.type === 'ready') updateReady(link.peer, packet.ready);
        else if (packet.type === 'chatSend') acceptChat(link.peer, packet.text);
        else if (packet.type === 'input' && active && !spectators.has(link.peer) && packet.round === round && integer(packet.seq) && packet.seq > 0) {
          const command = commandValue(packet.command);
          if (!command) return;
          if (lastRound !== round) { lastInput = 0; lastRound = round; }
          if (packet.seq <= lastInput) return;
          lastInput = packet.seq;
          emit('input', link.peer, command, packet.seq);
        }
        return;
      }
      if (packet.type === 'reject') return leave(typeof packet.reason === 'string' ? packet.reason.slice(0, 100) : 'Sala no disponible');
      if (packet.type === 'notice' && typeof packet.message === 'string') { status(packet.message.slice(0, 100)); return; }
      if (packet.type === 'chatHistory') {
        const entries = packet.entries;
        if (!connected() || chatSynced || !Array.isArray(entries) || entries.length > CHAT_LIMIT
          || !entries.every((entry, index) => validChatEntry(entry) && (!index || entry.id > entries[index - 1].id))) return;
        chat = entries.map(({ id, sender, name, spectator, text }) => ({ id, sender, name, spectator, text }));
        chatSerial = chat.at(-1)?.id ?? 0;
        chatSynced = true;
        emit('chat');
        return;
      }
      if (packet.type === 'chatMessage') {
        const entry = packet.entry;
        if (!connected() || active || !chatSynced || !validChatEntry(entry) || entry.id <= chatSerial) return;
        const { id, sender, name, spectator, text } = entry;
        chatSerial = id;
        chat.push({ id, sender, name, spectator, text });
        if (chat.length > CHAT_LIMIT) chat.shift();
        emit('chat');
        return;
      }
      if (packet.type === 'lobby' && validLobby(packet, link.peer)
        && ((!ids.length && (!packet.active || requestedSpectator)) || (packet.round === round && packet.active === active))) {
        const previous = ids;
        const previousSpectators = new Set(spectators);
        const lateJoin = !previous.length && packet.active;
        round = packet.round;
        ids = packet.players.map(player => player.id);
        names.clear(); teams.clear(); ready.clear(); spectators.clear();
        packet.players.forEach(player => {
          names.set(player.id, player.name); teams.set(player.id, player.teamId);
          if (player.ready) ready.add(player.id);
          if (player.spectator) spectators.add(player.id);
        });
        connecting = false;
        voiceSupported = true;
        if (!previous.length) {
          if (localName) send(link, { type: 'name', name: localName });
          status('Sala conectada');
        }
        for (const id of previous) if (!ids.includes(id) && !previousSpectators.has(id)) emit('gone', id);
        if (lateJoin) begin(packet.round, packet.matchPlayers);
        const next = new Map();
        ids.forEach((id, i) => { if (packet.voiceKeys[i]) next.set(id, packet.voiceKeys[i]); });
        lobby(next);
      } else if (packet.type === 'start' && !active && packet.round === round + 1 && playingIds().length >= 2
        && playingIds().every(id => ready.has(id) && teams.get(id) !== null)) begin(packet.round);
      else if (packet.type === 'frame' && active && packet.round === round && integer(packet.seq)
        && packet.seq > sequence && packetFits(packet.frame, 1_900_000)) {
        sequence = packet.seq;
        emit('frame', packet.frame);
      } else if (packet.type === 'reset' && active && packet.round === round) {
        active = false;
        matchRoster = [];
        ready.clear();
        emit('reset');
        emit('lobby');
      }
    });
  }

  function tick(owner) {
    if (peer !== owner) return;
    const now = Date.now();
    if (connecting && now - openedAt >= CONNECT_TIMEOUT) return leave('La conexión tardó demasiado. Revisá el código y volvé a intentar.');
    for (const [link, since] of pending) if (now - since >= CONNECT_TIMEOUT) { pending.delete(link); link.close(); }
    for (const link of links.values()) {
      if (!link.open) continue;
      if (now - link.roomSeen >= STALE_TIMEOUT) { link.roomDisconnect(); link.close(); }
      else send(link, { type: 'ping' });
    }
  }

  function open(code, isHost, spectating = false) {
    if (!/^[A-Z0-9]{6}$/.test(code)) { status('Ingresá un código de seis caracteres'); return false; }
    if (peer) leave();
    hosting = isHost;
    requestedSpectator = !isHost && spectating === true;
    connecting = true;
    room = code;
    openedAt = Date.now();
    status('Conectando…');
    let owner;
    try { owner = peer = new PeerClient(isHost ? PREFIX + code : undefined, peerOptions); }
    catch { leave('Este navegador no pudo abrir la conexión'); return false; }
    timer = setInterval(() => tick(owner), HEARTBEAT);
    timer.unref?.();
    owner.on('open', () => {
      if (peer !== owner) return;
      if (isHost) {
        ids = [owner.id];
        names.set(owner.id, localName);
        teams.set(owner.id, 0);
        connecting = false;
        voiceSupported = true;
        status('Sala lista');
        lobby();
      } else {
        try {
          const link = owner.connect(PREFIX + code, { label: CHANNEL, reliable: true, metadata: { spectator: requestedSpectator } });
          links.set(link.peer, link);
          attach(link, owner);
        } catch { leave('No se pudo conectar con la sala'); }
      }
    });
    owner.on('connection', link => {
      if (peer === owner && hosting && pending.size < 8) attach(link, owner); else link.close();
    });
    owner.on('call', call => {
      const { caller, receiver, room: targetRoom } = call.metadata || {};
      const id = call.peer;
      if (peer !== owner || !localStream || targetRoom !== room || !validId(id) || id >= owner.id
        || !ids.includes(id) || calls.has(id) || !validVoiceKey(caller) || voiceKeys.get(id) !== caller
        || receiver !== localKey || voiceKeys.get(owner.id) !== localKey) return call.close();
      trackCall(call);
      try { call.answer(localStream); } catch { closeCall(id, call, true); }
    });
    owner.on('error', error => {
      if (peer !== owner) return;
      // Media negotiation errors do not invalidate established data links.
      if (connected() && (error?.type === 'peer-unavailable' || error?.type === 'webrtc')) return;
      leave(error?.type === 'peer-unavailable' ? 'No se encontró la sala'
        : error?.type === 'unavailable-id' ? 'Ese código de sala ya está en uso. Creá otra sala.' : 'Falló la conexión. Volvé a intentar.');
    });
    owner.on('disconnected', () => { if (peer === owner) leave('Se perdió la conexión de la sala. Volvé a conectarte.'); });
    owner.on('close', () => { if (peer === owner) leave('Se cerró la conexión'); });
    emit('lobby');
    return true;
  }

  return {
    get id() { return peer?.id ?? ''; },
    get isHost() { return hosting; },
    get connected() { return connected(); },
    get roundActive() { return active; },
    get round() { return round; },
    get roomCode() { return room; },
    get players() { return players(); },
    get isSpectator() { return !!peer && spectators.has(peer.id); },
    get voiceSupported() { return voiceSupported; },
    get voiceMembers() { return ids.filter(id => voiceKeys.has(id)); },
    snapshot() { return { id: peer?.id ?? '', isHost: hosting, connected: connected(), connecting, code: room,
      players: players(), spectator: !!peer && spectators.has(peer.id), active, round, canStart: canStart(), message,
      chatReady: connected() && !active && (hosting || chatSynced), chat: chat.map(entry => ({ ...entry })) }; },
    host() { return open(crypto.randomUUID().slice(0, 6).toUpperCase(), true); },
    join(code, spectating = false) { return open(String(code).trim().toUpperCase(), false, spectating); },
    leave,
    setName(value) {
      const next = nameText(value);
      if (next === null || next === localName) return localName;
      localName = next;
      if (connected()) {
        if (hosting) { names.set(peer.id, next); lobby(); }
        else send(links.get(ids[0]), { type: 'name', name: next });
      }
      return localName;
    },
    selectTeam(value) {
      if (!connected() || active || spectators.has(peer.id) || !teamId(value)) return false;
      if (hosting) return updateTeam(peer.id, value);
      return send(links.get(ids[0]), { type: 'team', teamId: value });
    },
    setReady(value) {
      if (!connected() || active || spectators.has(peer.id) || typeof value !== 'boolean') return false;
      if (hosting) return updateReady(peer.id, value);
      return send(links.get(ids[0]), { type: 'ready', ready: value });
    },
    sendChat(value) {
      const text = chatText(value);
      if (!connected() || active || !text) return false;
      if (hosting) return acceptChat(peer.id, text);
      if (!chatSynced) return false;
      const now = Date.now();
      if (now - (lastChatAt.get(peer.id) ?? -Infinity) < CHAT_INTERVAL) return false;
      if (!send(links.get(ids[0]), { type: 'chatSend', text })) return false;
      lastChatAt.set(peer.id, now);
      return true;
    },
    startMatch() {
      if (!canStart()) return false;
      sendAll({ type: 'start', round: round + 1 });
      begin(round + 1);
      return true;
    },
    endMatch() {
      if (!hosting || !active) return false;
      active = false;
      matchRoster = [];
      ready.clear();
      sendAll({ type: 'reset', round });
      emit('reset');
      lobby();
      return true;
    },
    sendInput(value) {
      const command = commandValue(value);
      if (!active || !connected() || spectators.has(peer.id) || !command) return null;
      const seq = ++inputSequence;
      if (hosting) { emit('input', peer.id, command, seq); return seq; }
      return send(links.get(ids[0]), { type: 'input', round, seq, command }) ? seq : null;
    },
    broadcastFrame(frame) {
      if (!hosting || !active || !packetFits(frame, 1_900_000)) return false;
      const packet = { type: 'frame', round, seq: ++sequence, frame };
      for (const link of links.values()) {
        if (!link.bufferSize && !link.dataChannel?.bufferedAmount) send(link, packet);
      }
      return true;
    },
    setVoiceStream(stream) {
      if (stream !== null && (!connected() || !voiceSupported || !audioOnly(stream))) return false;
      if (localStream === stream) return true;
      localStream = stream;
      localKey = stream ? crypto.randomUUID() : null;
      for (const [id, call] of calls) closeCall(id, call);
      if (hosting && peer) voiceState(peer.id, localKey);
      else if (connected()) send(links.get(ids[0]), { type: 'voiceState', key: localKey });
      return true;
    },
  };
}
