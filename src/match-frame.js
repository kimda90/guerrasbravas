import { formationOf, isAlive } from './rules.js';

const count = value => value === Infinity ? '∞' : value;

function bodyPose(body) {
  const position = body.translation(), velocity = body.linvel();
  return { x: position.x, y: position.y, vx: velocity.x, vy: velocity.y };
}

export function makeMatchFrame(game, acks = {}, feedback = {}) {
  const ui = game.snapshot();
  ui.inventory = ui.inventory.map(({ id, count: amount, ownCount, borrowed, available }) =>
    ({ id, count: count(amount), ownCount: count(ownCount), borrowed, available }));
  ui.consumables = ui.consumables.map(({ id, count: amount, available }) => ({ id, count: count(amount), available }));
  const projectile = game.projectile;
  return {
    version: 1, time: game.clock, turn: game.turnSerial, ui,
    terrain: { revision: game.terrain.revision, polygons: game.terrain.polygons },
    units: game.units.map(unit => ({ id: unit.id, teamId: unit.teamId, x: unit.x, y: unit.y,
      vx: unit.body?.linvel().x ?? 0, vy: unit.body?.linvel().y ?? 0,
      health: unit.health, facing: unit.facing, shield: unit.shield, effect: unit.effect, selectedWeapon: unit.selectedWeapon,
      name: unit.name,
      neighbors: isAlive(unit) ? formationOf(unit, game.units, game.lineClear).neighbors : 0,
      walking: unit === game.active && game.phase === 'aiming' && game.moveInput !== 0,
      active: unit === game.active && game.phase === 'aiming',
      buff: isAlive(unit) ? formationOf(unit, game.units, game.lineClear).attack : 0 })),
    projectile: projectile ? { id: projectile.id, ...bodyPose(projectile.body),
      rotation: projectile.body.rotation(), angvel: projectile.body.angvel(), kind: projectile.weapon.id,
      color: game.teamFor(game.units.find(unit => unit.id === projectile.shooterId).teamId).accent } : null,
    loot: game.loot.map(item => ({ id: item.id, kind: item.kind, ...bodyPose(item.body) })),
    barriers: game.barriers.map(({ id, x, y, health, kind, color, tilt, teamColor, pattern }) => ({ id, x, y, health, kind, color, tilt, teamColor, pattern })),
    hazards: game.hazards.map(({ id, x, y }) => ({ id, x, y })),
    trajectory: game.trajectory, events: game.effectEvents.slice(), acks: { ...acks }, feedback: { ...feedback },
  };
}
