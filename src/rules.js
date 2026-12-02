import { RULES, PLATFORMS } from './config.js';

export const isAlive = unit => unit.health > 0;

export function neighborsOf(unit, units, lineClear) {
  return units.filter(other => other.id !== unit.id && isAlive(other)
    && other.teamId === unit.teamId
    && Math.hypot(other.x - unit.x, other.y - unit.y) <= RULES.allyRadius
    && lineClear(unit, other));
}

export function formationOf(unit, units, lineClear) {
  const neighbors = neighborsOf(unit, units, lineClear);
  const bonus = neighbors.length >= 2 ? 0.15 : neighbors.length === 1 ? 0.1 : 0;
  return { attack: bonus, defense: bonus, neighbors: neighbors.length };
}

export function inventoryFor(unit, units, lineClear, itemId) {
  const sources = [unit, ...neighborsOf(unit, units, lineClear)]
    .filter(owner => (owner.inventory[itemId] ?? 0) > 0);
  const count = sources.reduce((sum, owner) => sum + owner.inventory[itemId], 0);
  return {
    count,
    ownCount: unit.inventory[itemId] ?? 0,
    borrowed: sources.some(owner => owner.id !== unit.id),
    sources,
  };
}

export function spendItem(unit, units, lineClear, itemId) {
  const owner = inventoryFor(unit, units, lineClear, itemId).sources[0];
  if (!owner) return null;
  if (Number.isFinite(owner.inventory[itemId])) owner.inventory[itemId] -= 1;
  return { ownerId: owner.id, borrowed: owner.id !== unit.id };
}

export function canConsume(unit, itemId) {
  return isAlive(unit) && !unit.moved && !unit.consumed && !unit.acted
    && (itemId !== 'choripan' || unit.health < RULES.maxHealth);
}

export function consumeEffect(unit, itemId) {
  if (!canConsume(unit, itemId)) return false;
  unit.consumed = true;
  if (itemId === 'choripan') unit.health = Math.min(RULES.maxHealth, unit.health + 25);
  if (itemId === 'bag') {
    unit.effect = 'bag';
    unit.maxMovement = RULES.movement * 1.4;
    unit.movement = unit.maxMovement;
  }
  if (itemId === 'smoke') {
    unit.effect = 'smoke';
    unit.maxMovement = RULES.movement * 0.7;
    unit.movement = unit.maxMovement;
  }
  return true;
}

export function damageResult(amount, attackBonus, defenseBonus, vulnerable, shield) {
  const incoming = Math.max(0, Math.round(amount * (1 + attackBonus)
    * (1 - defenseBonus) * (vulnerable ? 1.2 : 1)));
  const absorbed = Math.min(shield, incoming);
  return { damage: incoming - absorbed, shield: shield - absorbed, absorbed };
}

export function nextLivingTeam(teams, units, current) {
  for (let offset = 1; offset <= teams.length; offset += 1) {
    const index = (current + offset) % teams.length;
    if (units.some(unit => unit.teamId === teams[index].id && isAlive(unit))) return index;
  }
  return -1;
}

// Shared local preview and host validation; point is the platform center.
export function canPlacePlatform(kind, point, unit, units, platforms, solidAt, waterY) {
  const size = PLATFORMS[kind];
  if (!size || !unit || !isAlive(unit) || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return false;
  const { x, y } = point, hw = size.width / 2, hh = size.height / 2;
  if (Math.hypot(x - unit.x, y - unit.y) > RULES.placementRadius
    || x - hw < 0 || x + hw > RULES.worldWidth || y - hh <= waterY || y + hh > RULES.worldHeight) return false;
  if (units.some(other => isAlive(other) && Math.abs(x - other.x) < hw + RULES.unitRadius + 0.04
    && Math.abs(y - other.y) < hh + RULES.unitHalfHeight + 0.04)) return false;
  if (platforms.some(other => {
    const extent = PLATFORMS[other.kind] || PLATFORMS.barrier;
    return Math.abs(x - other.x) < hw + extent.width / 2 && Math.abs(y - other.y) < hh + extent.height / 2;
  })) return false;
  const nx = Math.ceil(size.width / 0.15), ny = Math.ceil(size.height / 0.15);
  for (let ix = 0; ix <= nx; ix++) for (let iy = 0; iy <= ny; iy++) {
    if (solidAt(x - hw + size.width * ix / nx, y - hh + size.height * iy / ny)) return false;
  }
  return true;
}

// Capsule-versus-crate overlap without physical unit/crate collision impulses.
export function crateTouchesUnit(position, unit) {
  const dx = Math.max(0, Math.abs(position.x - unit.x) - 0.4);
  const dy = Math.max(0, Math.abs(position.y - unit.y) - 0.4 - 0.42);
  return Math.hypot(dx, dy) <= RULES.unitRadius;
}
