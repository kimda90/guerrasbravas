import RAPIER from '@dimforge/rapier2d-compat';
import { GameView } from './view.js';
import { GameUI } from './ui.js';
import { Game } from './game.js';
import './styles.css';

let game;
let view;
let gesture = null;

function cancelGesture() {
  if (!gesture) return;
  const pointerId = gesture.pointerId;
  gesture = null;
  ui.setAttackGesture(false);
  ui.viewport.classList.remove('is-panning');
  const canvas = view.renderer.domElement;
  if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
}

const ui = new GameUI({
  onStart: count => { cancelGesture(); game?.reset(count, true); },
  onSelectUnit: id => { cancelGesture(); game?.selectUnit(id); },
  onWeapon: id => { cancelGesture(); game?.selectWeapon(id); },
  onConsume: id => { cancelGesture(); game?.consume(id); },
  onFire: () => { cancelGesture(); game?.fire(); },
  onSkip: () => { cancelGesture(); game?.skip(); },
  onMove: direction => game?.move(direction),
  onJump: () => game?.jump(),
  onAim: angle => game?.aim(angle),
  onPower: power => game?.setPower(power),
  onZoom: delta => view?.zoom(delta),
  onOverview: () => view?.overview(),
  onRestart: () => { cancelGesture(); game?.reset(game.teams.length, true); },
  onPause: () => { cancelGesture(); game?.togglePause(); },
});

try {
  view = new GameView(ui.viewport);
  await RAPIER.init();
  game = new Game(view, ui);
  ui.setReady();
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) {
    window.__GB_TEST__ = { snapshot: () => ({ ...game.snapshot(), camera: view.getCameraState(),
      projectileVelocity: game.projectile ? { ...game.projectile.body.linvel() } : null }) };
  }
  const canvas = view.renderer.domElement;
  const canUseCamera = () => game.phase === 'aiming' || game.phase === 'resolving';
  const canFinishAttack = () => gesture?.type === 'attack' && game.phase === 'aiming'
    && game.active === gesture.unit && game.active.health > 0 && game.selectedWeapon === gesture.weapon;
  const updateAttack = event => {
    if (!canFinishAttack()) return;
    const pullback = gesture.x - event.clientX;
    const distance = Math.abs(pullback);
    // Pulling either way chooses the opposite firing side; the anchor unloads the shot.
    if (distance >= 4) gesture.facing = Math.sign(pullback);
    const pitch = Math.max(-89.9, Math.min(89.9, gesture.pitch + (gesture.y - event.clientY) * 0.4));
    game.aim(gesture.facing > 0 ? pitch : 180 - pitch);
    game.setPower(distance >= 4 ? distance / 2 : 0);
    ui.updateAttackGesture({ startX: gesture.x, startY: gesture.y, x: event.clientX, y: event.clientY,
      power: game.power, pullDirection: -gesture.facing });
  };

  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') {
      if (event.button === 0) game.aimAt(view.screenToWorld(event.clientX, event.clientY));
      return;
    }
    if (gesture) return;
    if (event.button === 1 && canUseCamera()) {
      gesture = { type: 'pan', pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      ui.viewport.classList.add('is-panning');
    } else if (event.button === 0 && game.phase === 'aiming' && game.active.health > 0) {
      const facing = Math.cos(game.angle * Math.PI / 180) < 0 ? -1 : 1;
      gesture = { type: 'attack', pointerId: event.pointerId, unit: game.active, weapon: game.selectedWeapon,
        x: event.clientX, y: event.clientY, facing, pitch: facing > 0 ? game.angle : 180 - game.angle };
      ui.setAttackGesture(true);
      updateAttack(event);
    } else return;
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const buttonMask = gesture.type === 'pan' ? 4 : 1;
    if (!(event.buttons & buttonMask)) { cancelGesture(); return; }
    if (gesture.type === 'pan') {
      view.panByPixels(event.clientX - gesture.x, event.clientY - gesture.y);
      gesture.x = event.clientX;
      gesture.y = event.clientY;
    } else if (canFinishAttack()) {
      updateAttack(event);
    } else cancelGesture();
  });
  canvas.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (event.button === 0) updateAttack(event);
    const fire = event.button === 0 && canFinishAttack() && game.power > 0;
    cancelGesture();
    if (fire) game.fire();
  });
  canvas.addEventListener('pointercancel', cancelGesture);
  canvas.addEventListener('lostpointercapture', cancelGesture);
  canvas.addEventListener('auxclick', event => { if (event.button === 1) event.preventDefault(); });
  canvas.addEventListener('wheel', event => {
    if (!canUseCamera() || event.deltaY === 0) return;
    event.preventDefault();
    view.zoom(-event.deltaY, event.clientX, event.clientY);
  }, { passive: false });

  const held = new Set();
  const editable = element => element instanceof HTMLElement && !!element.closest('input,select,textarea');
  const updateMovement = () => game.move((held.has('d') || held.has('ArrowRight') ? 1 : 0) - (held.has('a') || held.has('ArrowLeft') ? 1 : 0));
  window.addEventListener('keydown', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === 'Escape' && gesture) { event.preventDefault(); cancelGesture(); return; }
    if (editable(event.target)) return;
    if (event.target instanceof HTMLElement && event.target.closest('button') && ['Enter', ' '].includes(event.key)) return;
    if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(key)) { event.preventDefault(); held.add(key); updateMovement(); }
    if (event.repeat) return;
    if (key === ' ' || key === 'w') { event.preventDefault(); game.jump(); }
    if (key === 'Enter') { event.preventDefault(); cancelGesture(); game.fire(); }
    if (key === 'Escape' || key === 'p') {
      event.preventDefault();
      cancelGesture();
      game.togglePause();
    }
    if (key === 'ArrowUp') { event.preventDefault(); game.aim(game.angle + 2); }
    if (key === 'ArrowDown') { event.preventDefault(); game.aim(game.angle - 2); }
    if (key === 'q' || key === 'e') {
      const options = game.units.filter(unit => game.selectable(unit));
      const current = options.indexOf(game.active);
      const next = options[(current + (key === 'q' ? -1 : 1) + options.length) % options.length];
      if (next) { cancelGesture(); game.selectUnit(next.id); }
    }
  });
  window.addEventListener('keyup', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    held.delete(key);
    updateMovement();
  });
  window.addEventListener('blur', () => { cancelGesture(); held.clear(); game.move(0); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelGesture();
    if (document.hidden && (game.phase === 'aiming' || game.phase === 'resolving')) game.togglePause();
  });

  let previous = performance.now();
  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.08);
    previous = now;
    game.update(dt);
    if (gesture && (gesture.type === 'attack' ? !canFinishAttack() : !canUseCamera())) cancelGesture();
    view.render(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  ui.showError('No pudimos iniciar la cancha. Activá WebGL y recargá la página.');
}
