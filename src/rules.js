import { RULES } from './config.js';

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
  return isAlive(unit) && !unit.moved && !unit.consumed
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
