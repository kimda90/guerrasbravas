import RAPIER from '@dimforge/rapier2d-compat';
import { GameView } from './view.js';
import { GameUI } from './ui.js';
import { Game } from './game.js';
import './styles.css';

let game;
let view;
const ui = new GameUI({
  onStart: count => game?.reset(count, true),
  onSelectUnit: id => game?.selectUnit(id),
  onWeapon: id => game?.selectWeapon(id),
  onConsume: id => game?.consume(id),
  onFire: () => game?.fire(),
  onSkip: () => game?.skip(),
  onMove: direction => game?.move(direction),
  onJump: () => game?.jump(),
  onAim: angle => game?.aim(angle),
  onPower: power => game?.setPower(power),
  onZoom: delta => view?.zoom(delta),
  onOverview: () => view?.overview(),
  onRestart: () => game?.reset(game.teams.length, true),
  onPause: () => game?.togglePause(),
});

try {
  view = new GameView(ui.viewport);
  await RAPIER.init();
  game = new Game(view, ui);
  ui.setReady();
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) {
    window.__GB_TEST__ = { snapshot: () => game.snapshot() };
  }
  view.renderer.domElement.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    game.aimAt(view.screenToWorld(event.clientX, event.clientY));
  });

  const held = new Set();
  const editable = element => element instanceof HTMLElement && !!element.closest('input,select,textarea');
  const updateMovement = () => game.move((held.has('d') || held.has('ArrowRight') ? 1 : 0) - (held.has('a') || held.has('ArrowLeft') ? 1 : 0));
  window.addEventListener('keydown', event => {
    if (editable(event.target)) return;
    if (event.target instanceof HTMLElement && event.target.closest('button') && ['Enter', ' '].includes(event.key)) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(key)) { event.preventDefault(); held.add(key); updateMovement(); }
    if (event.repeat) return;
    if (key === ' ' || key === 'w') { event.preventDefault(); game.jump(); }
    if (key === 'Enter') { event.preventDefault(); game.fire(); }
    if (key === 'Escape' || key === 'p') { event.preventDefault(); game.togglePause(); }
    if (key === 'ArrowUp') { event.preventDefault(); game.aim(game.angle + 2); }
    if (key === 'ArrowDown') { event.preventDefault(); game.aim(game.angle - 2); }
    if (key === 'q' || key === 'e') {
      const options = game.units.filter(unit => game.selectable(unit));
      const current = options.indexOf(game.active);
      const next = options[(current + (key === 'q' ? -1 : 1) + options.length) % options.length];
      if (next) game.selectUnit(next.id);
    }
  });
  window.addEventListener('keyup', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    held.delete(key);
    updateMovement();
  });
  window.addEventListener('blur', () => { held.clear(); game.move(0); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (game.phase === 'aiming' || game.phase === 'resolving')) game.togglePause();
  });

  let previous = performance.now();
  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.08);
    previous = now;
    game.update(dt);
    view.render(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  ui.showError('No pudimos iniciar la cancha. Activá WebGL y recargá la página.');
}
