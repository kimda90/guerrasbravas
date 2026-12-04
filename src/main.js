import RAPIER from '@dimforge/rapier2d-compat';
import { GameView } from './view.js';
import { GameUI } from './ui.js';
import { Game } from './game.js';
import { createMultiplayer } from './multiplayer.js';
import { createVoice } from './voice.js';
import { createAudio } from './audio.js';
import { applyPlayerCommand } from './commands.js';
import { makeMatchFrame } from './match-frame.js';
import { RemoteMatch } from './remote-match.js';
import { PLATFORMS, RULES, aimFacing, adjustElevation, pullbackAim } from './config.js';
import { canPlacePlatform } from './rules.js';
import './styles.css';

let game, view, network, voice, remote;
let gesture = null, pausedLocally = false, pendingAction = null, localMove = 0;
let placementPoint = null;
let keyCharge = null;
let matchPlayers = [], lastMembers = [], acks = {}, feedback = {}, feedbackSerial = 0, lastFeedback = 0;
let executingPeer = null, lastRemoteMoveAt = 0, lastMoveSent = 0, lastTurn = '';
let voiceStatus = 'off';
const remoteVoiceStreams = new Set();
const held = new Set();
const sound = createAudio();
const parameters = new URLSearchParams(location.search);
const testing = import.meta.env.DEV || parameters.has('test');
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Storage is optional. */ } };
const read = key => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };
const online = () => Boolean(network?.roundActive);
const state = () => remote?.snapshot() || game?.snapshot();
// Guests follow the interpolated rendered unit, not the latest network packet.
function cameraUnitPosition(current = state()) {
  const active = current?.active;
  if (!(active?.health > 0)) return null;
  const model = remote && game.units.find(unit => unit.id === active.id)?.mesh;
  return model?.visible
    ? { x: model.position.x, y: model.position.y + RULES.unitHalfHeight }
    : active;
}

function focusActiveUnit(current = state()) {
  const position = cameraUnitPosition(current);
  if (position) view?.focus(position);
}
const myTeam = () => matchPlayers.find(player => player.id === network?.id)?.teamId;
const ownsTurn = current => !online() || (!network.isSpectator && current?.active?.teamId === myTeam());
const canMove = (current = state()) => current?.phase === 'aiming' && current.active?.health > 0
  && ownsTurn(current) && !pausedLocally && (!remote || Boolean(remote.playback.latest));
const canQueueMovement = (current = state()) => current?.active?.health > 0
  && (current.movementOpen ?? current.phase === 'aiming') && ownsTurn(current)
  && !pausedLocally && (!remote || Boolean(remote.playback.latest));
const canControl = (current = state()) => canMove(current) && !pendingAction;

function renderState(current = state()) {
  if (!current) return;
  ui.render({ ...current, canMove: canMove(current), canQueueMovement: canQueueMovement(current), canControl: canControl(current), networkOnline: online(), pausedLocally,
    localTeamId: online() ? myTeam() : null, localPlayerId: network?.id || '', spectator: online() && network.isSpectator, players: matchPlayers });
}

function cancelGesture() {
  keyCharge = null;
  if (!gesture) return;
  const pointerId = gesture.pointerId;
  gesture = null;
  ui.setAttackGesture(false);
  ui.viewport.classList.remove('is-panning');
  const canvas = view.renderer.domElement;
  if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
}

function processCommand(id, command, sequence) {
  const teamId = matchPlayers.find(player => player.id === id)?.teamId;
  executingPeer = id;
  try {
    if (applyPlayerCommand(game, teamId, command) && command.type === 'move') lastRemoteMoveAt = performance.now();
  } finally {
    executingPeer = null;
    if (Number.isSafeInteger(sequence)) acks[id] = sequence;
  }
}

function dispatch(command) {
  const current = state();
  const stop = command.type === 'move' && command.direction === 0;
  if (!current) return false;
  if (command.type === 'move') {
    if (!canQueueMovement(current) && !(stop && current.movementOpen && ownsTurn(current))) return false;
  } else if (!canControl(current)) return false;
  const input = { ...command, turn: current.turn };
  if (!online()) applyPlayerCommand(game, current.active.teamId, input);
  else if (network.isHost) processCommand(network.id, input);
  else {
    const sequence = network.sendInput(input);
    if (sequence === null) return false;
    if (command.type === 'aim') remote.setAim(command.angle, command.power);
    else if (command.type === 'move' && command.direction) {
      const nextAngle = aimFacing(current.angle) === command.direction ? current.angle : 180 - current.angle;
      remote.setAim(nextAngle, current.power);
    }
    else if (command.type !== 'move') pendingAction = sequence;
  }
  renderState();
  return true;
}

function aim(angle, power = state()?.power) {
  dispatch({ type: 'aim', angle: Math.max(-90, Math.min(270, Number(angle))), power: Math.max(0, Math.min(100, Number(power))) });
}

function placementKind(current = state()) {
  return canControl(current) && !current.active.acted && PLATFORMS[current.selectedWeapon] ? current.selectedWeapon : null;
}

function validPlacement(kind, point, current = state()) {
  return canPlacePlatform(kind, point, current?.active, current?.units || [],
    remote?.playback.latest?.barriers || game.barriers, (x, y) => game.terrain.solidAt(x, y), current.waterY);
}

function updatePlacement(point = placementPoint, current = state()) {
  const kind = placementKind(current);
  placementPoint = kind ? point : null;
  view?.setPlacementPreview(kind ? current.active : null, placementPoint, kind,
    Boolean(kind && placementPoint && validPlacement(kind, placementPoint, current)));
}

function placeAt(point) {
  const current = state(), kind = placementKind(current);
  if (!kind) return;
  if (!validPlacement(kind, point, current)) { ui.toast('Buscá un espacio libre dentro del círculo.'); return; }
  dispatch({ type: 'place', weapon: kind, x: point.x, y: point.y, tilt: point.tilt ?? 0 });
  updatePlacement(null);
}

function fire() {
  const current = state();
  cancelGesture();
  if (!current || current.active?.acted) return;
  if (placementKind(current)) {
    if (placementPoint) placeAt(placementPoint);
    else ui.toast('Hacé clic en el mapa dentro del radio de colocación.');
    return;
  }
  if (current && current.power > 0) dispatch({ type: 'fire', angle: current.angle, power: current.power, weapon: current.selectedWeapon });
}

function move(direction) {
  localMove = canQueueMovement() ? direction : 0;
  if (dispatch({ type: 'move', direction: localMove })) lastMoveSent = performance.now();
}

function releaseControls() {
  cancelGesture();
  held.clear();
  localMove = 0;
  dispatch({ type: 'move', direction: 0 });
}

function pause() {
  releaseControls();
  if (online()) {
    pausedLocally = !pausedLocally;
    renderState();
  } else game?.togglePause();
}

function rememberName(name) {
  const value = network?.setName(String(name ?? '').trim().slice(0, 24)) || '';
  save('guerras-bravas-player-name', value);
}

function resetMatch() {
  cancelGesture();
  held.clear();
  localMove = 0;
  remote?.dispose();
  remote = null;
  pausedLocally = false;
  pendingAction = null;
  matchPlayers = [];
  lastTurn = '';
  game?.reset(3, false);
  if (network) ui.setRoom(network.snapshot());
}

const ui = new GameUI({
  onStart: async count => {
    await sound.unlock();
    if (network?.connected) network.leave();
    remote?.dispose(); remote = null;
    pausedLocally = false; pendingAction = null; matchPlayers = [];
    cancelGesture(); lastTurn = ''; placementPoint = null; game?.reset(count, true);
  },
  onSelectUnit: id => { cancelGesture(); dispatch({ type: 'unit', id }); },
  onWeapon: id => { cancelGesture(); placementPoint = null; sound.play('ui'); dispatch({ type: 'weapon', id }); },
  onConsume: id => { cancelGesture(); dispatch({ type: 'consume', id }); },
  onSkip: () => { cancelGesture(); dispatch({ type: 'skip' }); },
  onMove: move,
  onJump: () => dispatch({ type: 'jump' }),
  onZoom: delta => view?.zoom(delta),
  onOverview: () => view?.overview(),
  onFocus: () => focusActiveUnit(),
  onRestart: () => {
    if (online()) { if (network.isHost) network.endMatch(); return; }
    cancelGesture(); pausedLocally = false; lastTurn = ''; placementPoint = null; game?.reset(game.teams.length, true);
  },
  onPause: pause,
  onMainMenu: () => { releaseControls(); voice?.reset(); network?.leave(); resetMatch(); },
  onCreateRoom: async name => { await sound.unlock(); rememberName(name); network.host(); },
  onJoinRoom: async (code, name, spectating) => { await sound.unlock(); rememberName(name); network.join(code, spectating); },
  onLeaveRoom: () => { releaseControls(); voice?.reset(); network?.leave('Saliste de la sala'); },
  onTeamSelect: id => { sound.play('ui'); network?.selectTeam(id); },
  onReady: ready => { sound.play('ready'); network?.setReady(ready); },
  onStartOnline: () => network?.startMatch(),
  onReturnLobby: () => { if (network?.isHost) network.endMatch(); },
  onNameChange: rememberName,
  onVoiceToggle: () => { void sound.unlock(); voice?.toggle(); },
  onSoundToggle: async () => { await sound.unlock(); sound.setMuted(!sound.muted); ui.setSoundMuted(sound.muted); },
});

try {
  // Lower rasterization cost only for explicit loopback browser-test sessions.
  // The production site and full-quality smoke test keep the default renderer.
  const fastRendering = parameters.has('test') && ['localhost', '127.0.0.1'].includes(location.hostname)
    && parameters.get('render') === 'fast';
  view = new GameView(ui.viewport, { fastRendering });
  await RAPIER.init();
  // Scripted browser scenarios may use the original ordered spawn fixture.
  // Never change randomized gameplay on the published site.
  const orderedFixture = testing && ['localhost', '127.0.0.1'].includes(location.hostname)
    && parameters.get('spawns') === 'ordered';
  game = new Game(view, {
    render: renderState,
    toast(message) {
      if (executingPeer && network?.roundActive && executingPeer !== network.id) {
        feedback[executingPeer] = { id: ++feedbackSerial, message };
      } else ui.toast(message);
    },
  }, event => { if (!online() || network.isHost) sound.play(event); }, orderedFixture ? () => 0.999999 : undefined);

  // The local signal server is used only by localhost browser tests. Published games use PeerJS Cloud.
  const localSignal = testing && parameters.get('peer') === 'local' && ['localhost', '127.0.0.1'].includes(location.hostname);
  const peerOptions = localSignal ? { host: location.hostname, port: 4174, path: '/peerjs', secure: false,
    config: { iceServers: [] } } : {};
  network = createMultiplayer({
    status() { ui.setRoom(network.snapshot()); },
    lobby() {
      const members = network.players.map(player => player.id);
      if (members.length > lastMembers.length) sound.play('roomJoin');
      if (members.length < lastMembers.length) sound.play('roomLeave');
      lastMembers = members;
      ui.setRoom(network.snapshot());
      renderState();
    },
    start(players) {
      cancelGesture(); held.clear(); localMove = 0;
      remote?.dispose(); remote = null;
      matchPlayers = players;
      acks = {}; feedback = {}; feedbackSerial = lastFeedback = 0;
      pausedLocally = false; pendingAction = null; lastTurn = '';
      game.reset(players, network.isHost);
      if (!network.isHost) remote = new RemoteMatch(game, event => sound.play(event), { skipInitialEvents: network.isSpectator });
      ui.setRoom(network.snapshot());
      renderState();
    },
    input: processCommand,
    frame(frame) {
      if (!remote?.receive(frame)) return;
      if (pendingAction !== null && (frame.acks?.[network.id] ?? -1) >= pendingAction) pendingAction = null;
      const notice = frame.feedback?.[network.id];
      if (notice && notice.id > lastFeedback) { lastFeedback = notice.id; ui.toast(notice.message); }
      renderState();
    },
    gone(id) {
      const player = matchPlayers.find(player => player.id === id);
      if (network.isHost && player) game.forfeitTeam(player.teamId);
    },
    reset: resetMatch,
    voiceStream: (id, stream) => {
      if (stream) remoteVoiceStreams.add(id); else remoteVoiceStreams.delete(id);
      voice?.remote(id, stream);
    },
    voiceReset: () => { remoteVoiceStreams.clear(); voice?.reset(); },
    voiceError: () => ui.toast('No se pudo conectar el audio de un jugador. Podés apagar y volver a activar el micrófono.'),
  }, undefined, peerOptions);
  voice = createVoice({ setStream: stream => network.setVoiceStream(stream), changed: (status, message) => {
    voiceStatus = status;
    if (status === 'off') remoteVoiceStreams.clear();
    ui.setVoiceState(status, message);
  } });
  const savedName = read('guerras-bravas-player-name');
  network.setName(savedName);
  ui.setPlayerName(savedName);
  ui.setSoundMuted(sound.muted);
  ui.setRoom(network.snapshot());
  ui.setReady();

  if (testing) {
    window.__GB_TEST__ = { snapshot: () => ({ ...state(), camera: view.getCameraState(),
      aimCone: { visible: view.aimCone.visible, length: view.aimCone.scale.x },
      trajectoryPoints: view.trajectory.geometry.drawRange.count,
      aimTarget: { visible: view.aimTarget.visible, x: view.aimTarget.position.x, y: view.aimTarget.position.y },
      projectileVelocity: remote ? (remote.playback.latest?.projectile ? { x: remote.playback.latest.projectile.vx, y: remote.playback.latest.projectile.vy } : null)
        : game.projectile ? { ...game.projectile.body.linvel() } : null,
      canControl: canControl(), network: network.snapshot(), playback: remote?.playback.stats ?? null,
      terrainRevision: game.terrain.revision, localPhysicsSteps: game.physicsSteps, sound: sound.snapshot(),
      voice: { state: voiceStatus, members: network.voiceMembers, remoteStreams: [...remoteVoiceStreams] },
    }) };
  }

  const canvas = view.renderer.domElement;
  const canUseCamera = () => ['aiming', 'resolving'].includes(state()?.phase);
  const canFinishAttack = () => gesture?.type === 'attack' && canControl() && !state()?.active?.acted
    && state().active?.id === gesture.unit && state().turn === gesture.turn && state().selectedWeapon === gesture.weapon;
  const updateAttack = event => {
    if (!canFinishAttack()) return;
    const result = pullbackAim(gesture.x - event.clientX, event.clientY - gesture.y, gesture.anchorAngle);
    gesture.facing = result.facing;
    aim(result.angle, result.power);
    ui.updateAttackGesture({ startX: gesture.x, startY: gesture.y, x: event.clientX, y: event.clientY,
      power: state().power, pullDirection: -gesture.facing });
  };

  canvas.addEventListener('pointerdown', event => {
    const current = state();
    if (gesture || keyCharge) return;
    if (event.button === 0 && placementKind(current)) {
      if (!event.isPrimary && event.pointerType !== 'mouse') return;
      event.preventDefault();
      const point = view.screenToWorld(event.clientX, event.clientY);
      if (placementKind(current) === 'barrier') { placeAt(point); return; }
      gesture = { type: 'flag', pointerId: event.pointerId, point, x: event.clientX, turn: current.turn, unit: current.active.id };
      updatePlacement({ ...point, tilt: 0 }, current);
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    // Mouse, touch and pen use the same pull-back gesture.
    if (!event.isPrimary && event.pointerType !== 'mouse') return;
    if (canUseCamera() && (event.button === 1 || (network?.isSpectator && event.button === 0))) {
      gesture = { type: 'pan', pointerId: event.pointerId, mask: event.button === 1 ? 4 : 1, x: event.clientX, y: event.clientY };
      ui.viewport.classList.add('is-panning');
    } else if (event.button === 0 && canControl(current) && !current.active.acted) {
      const facing = Math.cos(current.angle * Math.PI / 180) < 0 ? -1 : 1;
      gesture = { type: 'attack', pointerId: event.pointerId, unit: current.active.id, turn: current.turn,
        weapon: current.selectedWeapon, x: event.clientX, y: event.clientY, facing,
        anchorAngle: current.angle };
      ui.toggleInventory(false);
      ui.setAttackGesture(true);
      updateAttack(event);
    } else return;
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!gesture && placementKind()) updatePlacement(view.screenToWorld(event.clientX, event.clientY));
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const buttonMask = gesture.type === 'pan' ? gesture.mask : 1;
    if (!(event.buttons & buttonMask)) { cancelGesture(); return; }
    if (gesture.type === 'pan') {
      view.panByPixels(event.clientX - gesture.x, event.clientY - gesture.y);
      gesture.x = event.clientX; gesture.y = event.clientY;
    } else if (gesture.type === 'flag') {
      const dx = event.clientX - gesture.x;
      updatePlacement({ ...gesture.point, tilt: Math.abs(dx) < 16 ? 0 : Math.sign(dx) });
    } else if (canFinishAttack()) updateAttack(event);
    else cancelGesture();
  });
  canvas.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (gesture.type === 'flag') {
      const current = state(), dx = event.clientX - gesture.x;
      const point = { ...gesture.point, tilt: Math.abs(dx) < 16 ? 0 : Math.sign(dx) };
      const allowed = event.button === 0 && placementKind(current) === 'flag' && gesture.turn === current.turn && gesture.unit === current.active.id;
      cancelGesture();
      if (allowed) placeAt(point);
      return;
    }
    if (event.button === 0) updateAttack(event);
    const shouldFire = event.button === 0 && canFinishAttack() && state().power > 0;
    cancelGesture();
    if (shouldFire) fire();
  });
  ui.shell.addEventListener('contextmenu', event => { if (!canUseCamera()) return; event.preventDefault(); cancelGesture(); ui.toggleInventory(); });
  canvas.addEventListener('pointerleave', () => { if (gesture?.type !== 'flag') updatePlacement(null); });
  canvas.addEventListener('pointercancel', cancelGesture);
  canvas.addEventListener('lostpointercapture', cancelGesture);
  canvas.addEventListener('auxclick', event => { if (event.button === 1) event.preventDefault(); });
  canvas.addEventListener('wheel', event => {
    if (!canUseCamera() || event.deltaY === 0) return;
    event.preventDefault(); view.zoom(-event.deltaY, event.clientX, event.clientY);
  }, { passive: false });

  document.addEventListener('pointerdown', () => { void sound.unlock(); voice.retryPlayback(); }, { capture: true });
  const editable = element => element instanceof HTMLElement && !!element.closest('input,select,textarea');
  const movementKeys = ['a', 'd', 'ArrowLeft', 'ArrowRight'];
  const aimKeys = ['ArrowUp', 'ArrowDown'];
  const updateMovement = () => move((held.has('d') || held.has('ArrowRight') ? 1 : 0) - (held.has('a') || held.has('ArrowLeft') ? 1 : 0));
  let lastAimAt = performance.now();
  const updateKeyboardAim = () => {
    const now = performance.now();
    const elapsed = Math.max(0, (now - lastAimAt) / 1000);
    lastAimAt = now;
    const direction = Number(held.has('ArrowUp')) - Number(held.has('ArrowDown'));
    const current = state();
    if (!direction || !elapsed || gesture || !canControl(current) || current.active.acted) return;
    const angle = adjustElevation(current.angle, direction * RULES.aimDegreesPerSecond * elapsed);
    if (angle !== current.angle) aim(angle);
  };
  const canCharge = (current = state()) => canControl(current) && !current.active.acted && !placementKind(current)
    && (!keyCharge || (keyCharge.turn === current.turn && keyCharge.unit === current.active.id && keyCharge.weapon === current.selectedWeapon));
  const updateCharge = () => {
    if (!keyCharge) return;
    const current = state();
    if (!canCharge(current)) { keyCharge = null; return; }
    const power = Math.min(100, Math.max(0, (performance.now() - keyCharge.started) / 1000 * RULES.chargePerSecond));
    if (Math.abs(power - current.power) >= 1) aim(current.angle, power);
  };
  window.addEventListener('keydown', event => {
    void sound.unlock(); voice.retryPlayback();
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === 'Escape' && (gesture || keyCharge)) { event.preventDefault(); cancelGesture(); return; }
    if (key === 'Escape' && !ui.elements['inventory-panel'].hidden) { event.preventDefault(); ui.toggleInventory(false); return; }
    if (editable(event.target)) return;
    if (!canMove() && event.target instanceof HTMLElement && event.target.closest('button') && ['Enter', ' '].includes(event.key)) return;
    if (movementKeys.includes(key)) {
      event.preventDefault();
      if (!held.has(key)) { held.add(key); updateMovement(); }
    }
    if (aimKeys.includes(key)) {
      event.preventDefault();
      if (!held.has(key)) { updateKeyboardAim(); held.add(key); }
      return;
    }
    if (key === ' ') {
      if (canMove()) event.preventDefault();
      if (!event.repeat && !gesture && !keyCharge && canCharge()) {
        const current = state();
        keyCharge = { turn: current.turn, unit: current.active.id, weapon: current.selectedWeapon, started: performance.now() };
        ui.toggleInventory(false);
        aim(current.angle, 0);
      }
      return;
    }
    if (event.repeat) return;
    if (key === 'Enter' || key === 'w') { event.preventDefault(); dispatch({ type: 'jump' }); }
    if (key === 'c' && canUseCamera()) { event.preventDefault(); focusActiveUnit(); }
    if (key === 'i' && canUseCamera()) { event.preventDefault(); ui.toggleInventory(); }
    if (key === 'Escape' || key === 'p') { event.preventDefault(); pause(); }
    if ((key === 'q' || key === 'e') && canControl()) {
      const current = state(), options = current.units.filter(unit => unit.selectable);
      const index = options.findIndex(unit => unit.id === current.active.id);
      const next = options[(index + (key === 'q' ? -1 : 1) + options.length) % options.length];
      if (next) { cancelGesture(); dispatch({ type: 'unit', id: next.id }); }
    }
  });
  window.addEventListener('keyup', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === ' ' && keyCharge) {
      event.preventDefault();
      const current = state();
      if (canCharge(current)) {
        const power = Math.min(100, Math.max(1, (performance.now() - keyCharge.started) / 1000 * RULES.chargePerSecond));
        keyCharge = null;
        dispatch({ type: 'fire', angle: current.angle, power, weapon: current.selectedWeapon });
      } else keyCharge = null;
      return;
    }
    if (aimKeys.includes(key)) {
      if (held.has(key)) { updateKeyboardAim(); held.delete(key); }
      return;
    }
    if (held.delete(key) && movementKeys.includes(key)) updateMovement();
  });
  window.addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    releaseControls();
    if (online()) { pausedLocally = true; renderState(); }
    else if (['aiming', 'resolving'].includes(game.phase)) game.togglePause();
  });
  window.addEventListener('pagehide', () => { voice.dispose(); network.leave(); sound.dispose(); });

  let previous = performance.now(), snapshotTime = 0, remoteUiTime = 0;
  function frame(now) {
    const elapsed = Math.max(0, (now - previous) / 1000);
    const dt = Math.min(elapsed, 0.08);
    previous = now;
    if (remote) {
      remote.update(dt);
      remoteUiTime += dt;
      if (remoteUiTime > 0.08) { renderState(); remoteUiTime = 0; }
      if (localMove && canQueueMovement() && now - lastMoveSent > 200) move(localMove);
    } else {
      if (online() && game.moveInput && !ownsTurn(game.snapshot()) && now - lastRemoteMoveAt > 850) game.move(0);
      game.update(elapsed, elapsed);
      if (online() && network.isHost) {
        snapshotTime += dt;
        if (snapshotTime >= 0.05) { snapshotTime %= 0.05; network.broadcastFrame(makeMatchFrame(game, acks, feedback)); }
      }
    }
    const current = state();
    const turn = ['aiming','resolving'].includes(current?.phase) && (!remote || remote.playback.latest) ? `${current.turn}:${current.active?.id}` : '';
    if (turn && turn !== lastTurn) {
      if (lastTurn && !(network?.isSpectator && gesture?.type === 'pan')) { cancelGesture(); held.clear(); localMove = 0; }
      lastTurn = turn;
      placementPoint = null;
      if (!network?.isSpectator) focusActiveUnit(current);
    } else if (!turn && ['menu','victory'].includes(current?.phase)) lastTurn = '';
    if (turn && !pausedLocally) view.followUnit(cameraUnitPosition(current));
    updateKeyboardAim();
    updateCharge();
    updatePlacement(placementPoint, current);
    if (gesture && (gesture.type === 'attack' ? !canFinishAttack() : gesture.type === 'flag' ? placementKind(current) !== 'flag' || gesture.turn !== current.turn || gesture.unit !== current.active.id : !canUseCamera())) cancelGesture();
    view.render(dt);
    if (!ui.elements['inventory-panel'].hidden && current?.active) {
      const model = game.units.find(unit => unit.id === current.active.id)?.mesh;
      const pos = remote && model ? model.position : current.active;
      ui.positionInventory(view.project(pos.x, pos.y + (remote ? 0.76 : 0)));
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  ui.showError('No pudimos iniciar la cancha. Activá WebGL y recargá la página.');
}
