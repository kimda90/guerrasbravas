import { RULES, PLATFORMS, validPlatformTilt, platformBoxes } from './config.js';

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
  if (itemId === 'bag' || itemId === 'smoke') unit.effect = itemId;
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

// Oriented rectangles match both flag colliders, including the cloth.
function localPoint(box, point) {
  const dx = point.x - box.x, dy = point.y - box.y;
  const c = Math.cos(box.angle), s = Math.sin(box.angle);
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

function distanceToBox(box, point) {
  const p = localPoint(box, point);
  return Math.hypot(Math.max(0, Math.abs(p.x) - box.width / 2), Math.max(0, Math.abs(p.y) - box.height / 2));
}

export function platformDistance(platform, point) {
  return Math.min(...platformBoxes(platform.kind || 'barrier', platform).map(box => distanceToBox(box, point)));
}

export function platformContainsSupport(platform, feet) {
  return platformBlocksSegment(platform, { x: feet.x, y: feet.y + 0.16 }, { x: feet.x, y: feet.y - 0.25 });
}

export function platformContains(platform, point) {
  return platformDistance(platform, point) <= 0.00001;
}

function boxOverlap(a, b) {
  const axes = [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2];
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const axis of axes) {
    const radius = box => Math.abs(Math.cos(box.angle - axis)) * box.width / 2
      + Math.abs(Math.sin(box.angle - axis)) * box.height / 2;
    if (Math.abs(dx * Math.cos(axis) + dy * Math.sin(axis)) >= radius(a) + radius(b)) return false;
  }
  return true;
}

export function platformBlocksSegment(platform, a, b) {
  for (const box of platformBoxes(platform.kind || 'barrier', platform)) {
    const p = localPoint(box, a), q = localPoint(box, b);
    let low = 0, high = 1;
    for (const axis of ['x', 'y']) {
      const half = (axis === 'x' ? box.width : box.height) / 2;
      const delta = q[axis] - p[axis];
      if (Math.abs(delta) < 1e-9) {
        if (Math.abs(p[axis]) > half) { low = 2; break; }
      } else {
        const near = (-half - p[axis]) / delta, far = (half - p[axis]) / delta;
        low = Math.max(low, Math.min(near, far));
        high = Math.min(high, Math.max(near, far));
        if (low > high) break;
      }
    }
    if (low <= high) return true;
  }
  return false;
}

export function canPlacePlatform(kind, point, unit, units, platforms, solidAt, waterY) {
  if (!PLATFORMS[kind] || !unit || !isAlive(unit) || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)
    || !validPlatformTilt(kind, point.tilt) || Math.hypot(point.x - unit.x, point.y - unit.y) > RULES.placementRadius) return false;
  const existing = platforms.flatMap(other => platformBoxes(other.kind || 'barrier', other));
  for (const box of platformBoxes(kind, point)) {
    if (units.some(other => isAlive(other) && boxOverlap(box, {
      x: other.x, y: other.y, angle: 0,
      width: 2 * RULES.unitRadius + 0.08, height: 2 * RULES.unitHalfHeight + 0.08
    }))) return false;
    if (existing.some(other => boxOverlap(box, other))) return false;
    const nx = Math.ceil(box.width / 0.12), ny = Math.ceil(box.height / 0.12);
    const c = Math.cos(box.angle), s = Math.sin(box.angle);
    for (let ix = 0; ix <= nx; ix++) for (let iy = 0; iy <= ny; iy++) {
      const dx = -box.width / 2 + box.width * ix / nx, dy = -box.height / 2 + box.height * iy / ny;
      const x = box.x + dx * c - dy * s, y = box.y + dx * s + dy * c;
      if (x < 0 || x > RULES.worldWidth || y <= waterY || y > RULES.worldHeight || solidAt(x, y)) return false;
    }
  }
  return true;
}

// Capsule-versus-crate overlap without physical unit/crate collision impulses.
export function crateTouchesUnit(position, unit) {
  const dx = Math.max(0, Math.abs(position.x - unit.x) - 0.4);
  const dy = Math.max(0, Math.abs(position.y - unit.y) - 0.4 - 0.42);
  return Math.hypot(dx, dy) <= RULES.unitRadius;
}

export function movementSpeed(unit) {
  return RULES.speed * (unit.effect === 'bag' ? 1.4 : unit.effect === 'smoke' ? 0.7 : 1);
}

export function shuffled(values, random = Math.random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Choose a complete layout before moving any body. Never create a spawn inside
// destroyed ground, under water, against cover or in an active damage zone.
export function roundSpawnPoints(terrain, count, waterY, platforms = [], hazards = [], random = Math.random) {
  if (!count) return [];
  const candidates = [...terrain.spawnPoints];
  for (let x = 1.2; x < RULES.worldWidth - 1.2; x += 1.2) {
    const height = terrain.heightAt(x);
    if (height !== null) candidates.push({ x, y: height + 0.04 });
  }
  const safe = candidates.filter(({ x, y }) => {
    if (y <= waterY + 0.5) return false;
    for (const dx of [-0.3, 0, 0.3]) {
      if (!terrain.solidAt(x + dx, y - 0.16)) return false;
      for (const dy of [0.08, 0.5, 1, 1.5, 1.65])
        if (terrain.solidAt(x + dx, y + dy)) return false;
    }
    const center = { x, y: y + RULES.unitHalfHeight };
    return !platforms.some(item => platformDistance(item, center) < 1)
      && !hazards.some(item => Math.hypot(item.x - center.x, item.y - center.y) < 2.1);
  });
  // Try wider spacing first, with a smaller safe separation for damaged maps.
  for (const separation of [2.3, 1.8]) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const layout = [];
      for (const point of shuffled(safe, random)) {
        if (layout.every(other => Math.hypot(other.x - point.x, other.y - point.y) >= separation)) layout.push(point);
        if (layout.length === count) return layout;
      }
    }
  }
  return null;
}
