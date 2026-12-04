const finite = value => Number.isFinite(value) && Math.abs(value) <= 1e9;
const integer = value => Number.isSafeInteger(value) && value >= 0;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value, limit = 100) => typeof value === 'string' && value.length <= limit;
const coordinate = value => Number.isFinite(value) && Math.abs(value) <= 100_000;
const point = value => object(value) && coordinate(value.x) && coordinate(value.y);
const pose = value => point(value) && coordinate(value.vx) && coordinate(value.vy);
const phases = new Set(['menu', 'aiming', 'resolving', 'paused', 'victory']);
const kinds = new Set(['brick', 'chair', 'firecracker', 'bottle', 'tire']);
const heldWeapons = new Set([...kinds, 'stick', 'knife', 'pistol', 'drum', 'flag', 'barrier']);
const lootKinds = new Set(['ammo', 'choripan', 'bag', 'smoke', 'tools', 'armor']);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function rows(value, limit, validate) {
  return Array.isArray(value) && value.length <= limit && value.every(row => object(row) && integer(row.id) && validate(row))
    && new Set(value.map(row => row.id)).size === value.length;
}

function boundedData(value, budget = { left: 5000 }, depth = 0) {
  if (--budget.left < 0 || depth > 12) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return finite(value);
  if (typeof value === 'string') return value.length <= 4096;
  if (!object(value) && !Array.isArray(value)) return false;
  const values = Object.values(value);
  return values.length <= 256 && values.every(item => boundedData(item, budget, depth + 1));
}

function validTerrain(terrain) {
  if (!object(terrain) || !integer(terrain.revision) || !Array.isArray(terrain.polygons) || terrain.polygons.length > 256) return false;
  let vertices = 0;
  for (const polygon of terrain.polygons) {
    if (!Array.isArray(polygon) || !polygon.length || polygon.length > 256) return false;
    for (const ring of polygon) {
      if (!Array.isArray(ring) || ring.length < 4 || (vertices += ring.length) > 20_000) return false;
      if (!ring.every(vertex => Array.isArray(vertex) && vertex.length === 2 && vertex.every(coordinate))) return false;
    }
  }
  return true;
}

function validFrame(frame) {
  if (!object(frame) || frame.version !== 1 || !finite(frame.time) || frame.time < 0 || !integer(frame.turn)
    || !object(frame.ui) || !phases.has(frame.ui.phase) || frame.ui.turn !== frame.turn || !boundedData(frame.ui)
    || !Array.isArray(frame.ui.inventory) || frame.ui.inventory.length > 32
    || !frame.ui.inventory.every(item => object(item) && text(item.id, 32))
    || !Array.isArray(frame.ui.consumables) || frame.ui.consumables.length > 8
    || !frame.ui.consumables.every(item => object(item) && text(item.id, 32))
    || !Array.isArray(frame.ui.teams) || !frame.ui.teams.length || frame.ui.teams.length > 4
    || !frame.ui.teams.every(team => object(team) && Number.isInteger(team.id) && team.id >= 0 && team.id < 4 && text(team.accent, 40))
    || new Set(frame.ui.teams.map(team => team.id)).size !== frame.ui.teams.length
    || !validTerrain(frame.terrain)) return false;
  if (!rows(frame.units, 16, unit => unit.id < 16 && pose(unit) && Number.isInteger(unit.teamId)
    && unit.teamId >= 0 && unit.teamId < 4 && finite(unit.health) && unit.health >= 0 && unit.health <= 100
    && [-1, 1].includes(unit.facing) && finite(unit.shield) && unit.shield >= 0 && unit.shield <= 100
    && finite(unit.buff) && unit.buff >= 0 && unit.buff <= 1 && [null, 'bag', 'smoke'].includes(unit.effect)
    && typeof unit.walking === 'boolean' && typeof unit.active === 'boolean'
    && (unit.selectedWeapon === undefined || heldWeapons.has(unit.selectedWeapon))
    && frame.ui.teams.some(team => team.id === unit.teamId))) return false;
  if (frame.projectile !== null && (!object(frame.projectile) || !integer(frame.projectile.id) || !pose(frame.projectile)
    || !finite(frame.projectile.rotation) || !finite(frame.projectile.angvel)
    || !kinds.has(frame.projectile.kind) || !text(frame.projectile.color, 40))) return false;
  if (!rows(frame.loot, 64, item => pose(item) && lootKinds.has(item.kind))
    || !rows(frame.barriers, 64, item => point(item) && finite(item.health) && item.health >= 0 && (item.kind === undefined || ['flag', 'barrier'].includes(item.kind)) && (item.color === undefined || text(item.color, 40)) && (item.tilt === undefined || (item.kind === 'flag' ? [-1, 0, 1].includes(item.tilt) : item.tilt === 0)) && (item.teamColor === undefined || text(item.teamColor, 40)) && (item.pattern === undefined || ['band', 'sash', 'halves', 'stripes'].includes(item.pattern)))
    || !rows(frame.hazards, 64, point)) return false;
  if (!object(frame.trajectory) || !Array.isArray(frame.trajectory.points) || frame.trajectory.points.length > 256
    || !frame.trajectory.points.every(point) || !text(frame.trajectory.color, 40)) return false;
  if (!rows(frame.events, 64, event => text(event.type, 40) && event.type.length > 0 && finite(event.time)
    && boundedData(event)
    && (!['impact', 'damage', 'eliminate', 'pickup', 'jump', 'shot', 'consume'].includes(event.type) || point(event))
    && (event.type !== 'impact' || (integer(event.count) && event.count <= 128 && text(event.color, 40)))
    && (event.type !== 'damage' || (finite(event.amount) && event.amount >= 0 && event.amount <= 100))
    && (event.type !== 'countdown' || (Number.isInteger(event.second) && event.second >= 1 && event.second <= 5 && Number.isInteger(event.teamId) && event.teamId >= 0 && event.teamId < 4))
    && (event.type !== 'eliminate' || text(event.color, 40))
    && (event.type !== 'pickup' || text(event.label, 100)))) return false;
  if (!object(frame.acks) || Object.keys(frame.acks).length > 4 || !Object.entries(frame.acks).every(([id, seq]) => text(id) && integer(seq))) return false;
  return object(frame.feedback) && Object.keys(frame.feedback).length <= 4
    && Object.entries(frame.feedback).every(([id, value]) => text(id) && object(value) && integer(value.id) && text(value.message, 240));
}

function interpolate(latest, from, to, fraction, ahead) {
  if (!from || !to || from.id !== latest.id || to.id !== latest.id) return { ...latest };
  return { ...latest,
    x: from.x + (to.x - from.x) * fraction + to.vx * ahead,
    y: from.y + (to.y - from.y) * fraction + to.vy * ahead,
    vx: from.vx + (to.vx - from.vx) * fraction,
    vy: from.vy + (to.vy - from.vy) * fraction,
  };
}

/** A short presentation buffer; authority and physics always remain on the host. */
export function createFramePlayback({ delay = 0.1, maxExtrapolation = 0.1 } = {}) {
  delay = Number.isFinite(delay) ? clamp(delay, 0, 0.5) : 0.1;
  maxExtrapolation = Number.isFinite(maxExtrapolation) ? clamp(maxExtrapolation, 0, 0.25) : 0.1;
  const frames = [];
  let latest = null, clock = 0, age = 0, resyncs = 0, projectileEpoch = 0;

  function reset() {
    frames.length = 0;
    latest = null;
    clock = age = resyncs = projectileEpoch = 0;
  }

  function receive(value) {
    if (!validFrame(value) || (latest && (value.time < latest.time || value.turn < latest.turn
      || value.terrain.revision < latest.terrain.revision))) return false;
    const frame = structuredClone(value);
    const resync = !latest || age > 0.75 || frame.time - latest.time > 0.75 || frame.turn > latest.turn;
    if (resync) {
      frames.length = 0;
      clock = latest ? Math.max(clock, frame.time - delay) : frame.time - delay;
      resyncs += 1;
    }
    if (resync || frame.projectile?.id !== latest?.projectile?.id || frame.projectile?.kind !== latest?.projectile?.kind) projectileEpoch += 1;
    if (frames.at(-1)?.frame.time === frame.time) frames.pop();
    frames.push({ frame, projectileEpoch });
    if (frames.length > 12) frames.shift();
    latest = frame;
    age = 0;
    return true;
  }

  function advance(dt) {
    if (!latest) return null;
    const step = Number.isFinite(dt) ? clamp(dt, 0, 60) : 0;
    age += step;
    // Bursts can replace the oldest samples; catch up only by moving forward.
    if (clock < frames[0].frame.time - delay - 0.02) {
      clock = Math.max(clock, latest.time - delay);
      resyncs += 1;
    }
    const drift = latest.time - delay - clock;
    const rate = clamp(1 + drift * 2, 0.9, 1.1);
    clock = Math.max(clock, Math.min(clock + step * rate, latest.time + maxExtrapolation));
    while (frames.length > 1 && frames[1].frame.time <= clock) frames.shift();
    const a = frames[0], b = frames[1] ?? a;
    const fraction = a === b ? 0 : clamp((clock - a.frame.time) / (b.frame.time - a.frame.time), 0, 1);
    const ahead = clamp(clock - b.frame.time, 0, maxExtrapolation);
    const sample = (rows, key) => {
      const from = new Map(a.frame[key].map(item => [item.id, item]));
      const to = new Map(b.frame[key].map(item => [item.id, item]));
      return rows.map(item => interpolate(item, from.get(item.id), to.get(item.id), fraction, ahead));
    };
    let projectile = latest.projectile && { ...latest.projectile };
    if (projectile && a.projectileEpoch === projectileEpoch && b.projectileEpoch === projectileEpoch
      && a.frame.projectile?.id === projectile.id && b.frame.projectile?.id === projectile.id) {
      const from = a.frame.projectile, to = b.frame.projectile;
      projectile = interpolate(projectile, from, to, fraction, ahead);
      const angle = Math.atan2(Math.sin(to.rotation - from.rotation), Math.cos(to.rotation - from.rotation));
      projectile.rotation = from.rotation + angle * fraction + to.angvel * ahead;
      projectile.angvel = from.angvel + (to.angvel - from.angvel) * fraction;
    }
    return { ...latest, units: sample(latest.units, 'units'), loot: sample(latest.loot, 'loot'), projectile };
  }

  return { receive, advance, reset,
    get latest() { return latest; },
    get stats() { return { buffered: frames.length, clock, age, resyncs }; },
  };
}
