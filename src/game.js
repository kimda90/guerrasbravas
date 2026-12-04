import RAPIER from '@dimforge/rapier2d-compat';
import { RULES, TEAMS, WEAPONS, CONSUMABLES, ITEMS, initialInventory, PLATFORMS, projectileSpeed, projectilePoint, windAcceleration, aimGuide, platformParts, platformRotation } from './config.js';
import { Terrain } from './terrain.js';
import { canConsume, consumeEffect, damageResult, formationOf, inventoryFor, isAlive, nextLivingTeam, spendItem, canPlacePlatform, crateTouchesUnit, movementSpeed, platformBlocksSegment, platformDistance, platformContainsSupport, shuffled } from './rules.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const names = ['Tano', 'Rulo', 'Pela', 'Toto'];
const pickupNames = { ammo: 'MUNICIÓN', tools: 'HERRAMIENTAS', armor: 'PROTECCIÓN', choripan: 'CHORIPÁN', bag: 'BOLSITA BLANCA', smoke: 'CIGARROS LOCOS' };

export class Game {
  constructor(view, ui, onEvent = () => {}, spawnRandom = Math.random) {
    this.view = view;
    this.ui = ui;
    this.onEvent = onEvent;
    this.spawnRandom = spawnRandom;
    this.units = [];
    this.loot = [];
    this.barriers = [];
    this.hazards = [];
    this.lastUnits = new Map();
    this.accumulator = 0;
    this.uiClock = 0;
    this.clock = 0;
    this.physicsSteps = 0;
    this.moveInput = 0;
    this.reset(3, false);
  }

  reset(teamCount = 3, play = true) {
    if (this.projectile) this.view.remove(this.projectile.mesh);
    for (const unit of this.units) this.view.remove(unit.mesh);
    for (const item of this.loot) this.view.remove(item.mesh);
    for (const barrier of this.barriers) this.view.remove(barrier.mesh);
    for (const hazard of this.hazards) this.view.remove(hazard.mesh);
    this.terrain?.dispose();
    this.events?.free();
    this.world?.free();
    this.world = new RAPIER.World({ x: 0, y: RULES.gravity });
    this.world.timestep = RULES.fixedStep;
    this.unitClearance = new RAPIER.Capsule(0.42, RULES.unitRadius - 0.02);
    this.events = new RAPIER.EventQueue(true);
    this.terrain = new Terrain(this.view.scene, this.world);
    this.teams = Array.isArray(teamCount)
      ? teamCount.map(player => ({ ...TEAMS[player.teamId], playerId: player.id, playerName: player.name }))
      : TEAMS.slice(0, clamp(Number(teamCount), 2, 4)).map(team => ({ ...team }));
    this.stats = new Map(this.teams.map(team => [team.id, { kills: 0, damage: 0, eliminatedAt: null, disconnected: false }]));
    this.turnSerial = 1;
    this.countdownSecond = null;
    this.wind = this.nextWind();
    this.matchElapsed = 0;
    this.endAfterResolve = false;
    this.entitySerial = 0;
    this.effectSerial = 0;
    this.effectEvents = [];
    this.setTrajectory([]);
    this.view.setAimGuide?.(null);
    this.units = [];
    this.loot = [];
    this.barriers = [];
    this.hazards = [];
    this.projectile = null;
    this.colliderUnits = new Map();
    this.lastUnits.clear();
    this.round = 1;
    this.teamIndex = 0;
    this.selectedWeapon = 'chair';
    this.angle = 42;
    this.power = 58;
    this.moveInput = 0;
    this.accumulator = 0;
    this.waterY = -7.2;
    this.view.setWaterLevel(this.waterY);
    this.view.overview();
    this.winner = null;
    this.dropSerial = 0;
    this.clock = 0;
    this.physicsSteps = 0;
    const counts = this.teams.map(() => 0);
    shuffled(this.terrain.spawnPoints.slice(0, this.teams.length * RULES.unitsPerTeam), this.spawnRandom).forEach((point, i) => {
      const slot = Math.floor(i / 2) % this.teams.length;
      const teamId = this.teams[slot].id;
      const index = counts[slot]++;
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(point.x, point.y + RULES.unitHalfHeight)
        .lockRotations().setLinearDamping(0.25).setCcdEnabled(true));
      const collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(0.42, RULES.unitRadius)
        .setFriction(0.8).setRestitution(0).setDensity(1)
        // Units never exchange contact impulses. Upper support is handled separately.
        .setCollisionGroups(0x0001fffe), body);
      const unit = {
        id: i, name: names[index], teamId, index, body, collider,
        x: point.x, y: point.y + RULES.unitHalfHeight, health: 100, shield: 0,
        inventory: initialInventory(index), selectedWeapon: 'chair', facing: point.x > 44 ? -1 : 1,
        moved: false, consumed: false, acted: false, effect: null, peak: point.y + RULES.unitHalfHeight,
        grounded: true, jumping: false,
        mesh: this.view.createUnit(this.teams[slot], index),
      };
      this.units.push(unit);
      this.colliderUnits.set(collider.handle, unit);
    });
    for (let i = 0; i < 45; i += 1) this.world.step();
    for (const unit of this.units) {
      Object.assign(unit, unit.body.translation());
      unit.peak = unit.y;
    }
    this.phase = play ? 'aiming' : 'menu';
    this.active = this.units[0];
    this.timeLeft = RULES.turnSeconds;
    this.turnMessage = 'La esquina de la cancha';
    this.planDrop();
    this.activate(this.active);
    this.drawUnits();
    this.refreshUi();
    if (play) {
      this.ui.toast('¡Arranca la previa! Elegí tu posición y apuntá.');
      this.emit('start');
    }
  }

  nextWind() { return Math.round((Math.random() * 2 - 1) * RULES.maxWind * 10) / 10 || 0; }

  teamFor(id) { return this.teams.find(team => team.id === id); }

  emit(type, data = {}) {
    const event = { id: ++this.effectSerial, type, time: this.clock, ...data };
    this.effectEvents.push(event);
    if (this.effectEvents.length > 64) this.effectEvents.shift();
    this.onEvent(event);
  }

  setTrajectory(points, color = '#fff0c4') {
    this.trajectory = { points, color };
    this.view.setTrajectory(points, color);
  }

  recordDamage(unit, previousHealth, sourceTeamId) {
    if (sourceTeamId === unit.teamId || !this.stats.has(sourceTeamId)) return;
    const amount = Math.max(0, previousHealth - unit.health);
    this.stats.get(sourceTeamId).damage += amount;
    if (amount > 0) unit.lastHit = { teamId: sourceTeamId, turn: this.turnSerial };
  }

  leaderboard() {
    const rows = this.teams.map(team => {
      const units = this.units.filter(unit => unit.teamId === team.id);
      return { teamId: team.id, teamName: team.name, color: team.color, playerName: team.playerName || team.name,
        alive: units.filter(isAlive).length, totalHealth: units.reduce((sum, unit) => sum + unit.health, 0),
        ...this.stats.get(team.id) };
    });
    rows.sort((a, b) => Number(b.teamId === this.winner?.id) - Number(a.teamId === this.winner?.id)
      || Number(b.alive > 0) - Number(a.alive > 0)
      || (a.alive && b.alive ? b.alive - a.alive || b.totalHealth - a.totalHealth : (b.eliminatedAt ?? 0) - (a.eliminatedAt ?? 0))
      || b.kills - a.kills || b.damage - a.damage || a.teamId - b.teamId);
    return rows.map((row, index) => ({ ...row, damage: Math.round(row.damage), rank: index + 1 }));
  }

  forfeitTeam(teamId) {
    const stats = this.stats.get(teamId);
    if (!stats || stats.disconnected) return;
    stats.disconnected = true;
    for (const unit of this.units.filter(unit => unit.teamId === teamId && isAlive(unit))) {
      unit.lastHit = null;
      this.eliminate(unit);
    }
    if (this.phase === 'aiming' && (this.active.teamId === teamId || this.units.filter(isAlive).every(unit => unit.teamId === this.active.teamId))) this.skip();
    this.refreshUi();
  }

  lineClear = (a, b) => {
    if (!this.terrain.lineClear(a, b)) return false;
    if (this.barriers.some(barrier => platformBlocksSegment(barrier, a, b))) return false;
    return true;
  };

  activate(unit) {
    this.active = unit;
    unit.moved = false;
    unit.consumed = false;
    unit.acted = false;
    this.moveInput = 0;
    this.angle = unit.facing < 0 ? 138 : 42;
    if (!inventoryFor(unit, this.units, this.lineClear, unit.selectedWeapon).count) unit.selectedWeapon = 'brick';
    this.selectedWeapon = unit.selectedWeapon;
    this.view.setHeldItem?.(unit.mesh, this.selectedWeapon);
    this.dirty = true;
  }

  selectUnit(id) {
    if (this.phase !== 'aiming' || this.active.moved || this.active.consumed || this.active.acted) return;
    const unit = this.units.find(candidate => candidate.id === id);
    if (!unit || !this.selectable(unit)) return;
    this.activate(unit);
    this.refreshUi();
  }

  selectable(unit) {
    const living = this.units.filter(candidate => candidate.teamId === this.teams[this.teamIndex].id && isAlive(candidate));
    return isAlive(unit) && unit.teamId === this.teams[this.teamIndex].id
      && (living.length === 1 || this.lastUnits.get(unit.teamId) !== unit.id);
  }

  selectWeapon(id) {
    if (this.phase !== 'aiming' || this.active.acted || !WEAPONS.some(item => item.id === id)) return;
    if (!inventoryFor(this.active, this.units, this.lineClear, id).count) return;
    this.active.selectedWeapon = this.selectedWeapon = id;
    this.view.setHeldItem?.(this.active.mesh, id);
    this.dirty = true;
    this.refreshUi();
  }

  consume(id) {
    if (this.phase !== 'aiming' || !CONSUMABLES.some(item => item.id === id)) return;
    const unit = this.active;
    if (!canConsume(unit, id)) return;
    if (!spendItem(unit, this.units, this.lineClear, id)) return;
    consumeEffect(unit, id);
    this.emit('consume', { item: id, x: unit.x, y: unit.y });
    this.view.floatText(unit.x, unit.y + 1.6, id === 'choripan' ? '+25' : id === 'bag' ? '¡A MIL!' : 'EN LA SUYA', '#ffda6b');
    this.ui.toast(id === 'bag' ? 'Más velocidad, más exposición. Elegí bien dónde terminar.'
      : id === 'smoke' ? 'Trayectoria completa. Este turno corrés más lento.' : 'Un choripán y seguimos.');
    this.dirty = true;
    this.refreshUi();
  }

  aim(angle) {
    if (this.phase !== 'aiming') return;
    this.angle = clamp(Number(angle), -90, 270);
    this.active.facing = Math.cos(this.angle * Math.PI / 180) < 0 ? -1 : 1;
    this.dirty = true;
  }

  aimAt(point) {
    if (this.phase !== 'aiming') return;
    const own = this.units.find(unit => this.selectable(unit) && Math.hypot(unit.x - point.x, unit.y - point.y) < 1.1);
    if (own && own !== this.active) { this.selectUnit(own.id); return; }
    let angle = Math.atan2(point.y - this.active.y - 0.15, point.x - this.active.x) * 180 / Math.PI;
    if (angle < -90) angle += 360;
    this.aim(angle);
  }

  setPower(power) { this.power = clamp(Number(power), 0, 100); this.dirty = true; }
  movementOpen() {
    return this.active?.health > 0 && (this.phase === 'aiming'
      || (this.phase === 'resolving' && !this.endAfterResolve && this.timeLeft > 0));
  }

  move(direction) {
    this.moveInput = this.movementOpen() ? direction : 0;
    if (this.phase === 'aiming' && this.moveInput) {
      // Turning preserves the vertical elevation of the aiming target.
      const facing = Math.cos(this.angle * Math.PI / 180) < 0 ? -1 : 1;
      if (facing !== this.moveInput) this.aim(180 - this.angle);
      this.active.facing = this.moveInput;
      this.active.moved = true;
    }
  }

  jump() {
    if (this.phase !== 'aiming' || !isAlive(this.active) || !this.active.body || !this.active.grounded) return;
    const unit = this.active;
    const vx = this.moveInput ? this.moveInput * movementSpeed(unit) : unit.body.linvel().x;
    unit.body.setLinvel({ x: vx, y: RULES.jumpSpeed }, true);
    unit.moved = true;
    unit.jumping = true;
    this.emit('jump', { x: unit.x, y: unit.y });
    unit.grounded = false;
    this.dirty = true;
  }

  shotVector() {
    const radians = this.angle * Math.PI / 180;
    return { x: Math.cos(radians), y: Math.sin(radians) };
  }

  shotOrigin() {
    const direction = this.shotVector();
    return { x: this.active.x + direction.x * 0.8, y: this.active.y + 0.25 + direction.y * 0.45 };
  }

  fire() {
    if (this.phase !== 'aiming' || !isAlive(this.active) || this.active.acted) return false;
    const unit = this.active, weapon = ITEMS[this.selectedWeapon];
    if (PLATFORMS[weapon.id]) return false;
    if (weapon.type === 'projectile' && this.power <= 0) return;
    if (!inventoryFor(unit, this.units, this.lineClear, weapon.id).count) {
      this.ui.toast('Ese objeto ya no está al alcance. Elegí otro.');
      this.selectWeapon('brick');
      return;
    }
    const source = spendItem(unit, this.units, this.lineClear, weapon.id);
    if (!source) return;
    unit.acted = true;
    this.timeLeft = Math.min(this.timeLeft, RULES.retreatSeconds);
    this.endAfterResolve = false;
    this.lastUnits.set(unit.teamId, unit.id);
    this.phase = 'resolving';
    // Retain the input, but wait for physics resolution before applying it.
    this.resolveTimer = 1.5;
    this.setTrajectory([]);
    this.attackBonus = formationOf(unit, this.units, this.lineClear).attack;
    const direction = this.shotVector(), origin = this.shotOrigin();
    this.emit('shot', { weapon: weapon.id, x: origin.x, y: origin.y });

    if (weapon.type === 'projectile') {
      const speed = projectileSpeed(weapon, this.power);
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(origin.x, origin.y).setLinvel(direction.x * speed, direction.y * speed)
        .setAngvel(weapon.id === 'chair' ? -unit.facing * 6 : unit.facing * 3)
        .setCcdEnabled(true));
      const radius = weapon.id === 'chair' ? 0.25 : weapon.id === 'tire' ? 0.4 : 0.18;
      const collider = this.world.createCollider(RAPIER.ColliderDesc.ball(radius)
        .setMass(weapon.mass).setRestitution(weapon.id === 'tire' ? 0.72 : 0.05)
        .setFriction(0.2).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
      const mesh = this.view.createProp(weapon.id, this.teamFor(unit.teamId).accent);
      this.view.scene.add(mesh);
      this.projectile = { id: ++this.entitySerial, body, collider, mesh, weapon, time: 0, bounces: 0, shooterId: unit.id, attackBonus: this.attackBonus };
    } else if (weapon.type === 'ray') {
      const ray = new RAPIER.Ray(origin, direction);
      const hit = this.world.castRay(ray, weapon.range, true, undefined, undefined, unit.collider, unit.body);
      const distance = hit?.timeOfImpact ?? weapon.range;
      const endpoint = { x: origin.x + direction.x * distance, y: origin.y + direction.y * distance };
      const target = hit ? this.colliderUnits.get(hit.collider.handle) : null;
      if (target) this.damage(target, weapon.damage, this.attackBonus, { x: direction.x * weapon.push, y: 1 }, false, unit.teamId);
      if (hit) this.damageBarrier(hit.collider.handle, weapon.damage);
      // The actual impact is shown with particles, not a predictive trajectory.
      this.view.burst(endpoint.x, endpoint.y, '#ffe3a5', 8);
      this.emit('impact', { weapon: weapon.id, x: endpoint.x, y: endpoint.y, color: '#ffe3a5', count: 8 });
    } else if (weapon.type === 'melee') {
      let hits = 0;
      for (const target of this.units) {
        if (target === unit || !isAlive(target)) continue;
        const dx = target.x - unit.x, dy = target.y - unit.y;
        if (Math.hypot(dx, dy) > weapon.range || dx * unit.facing < -0.1 || !this.lineClear(unit, target)) continue;
        this.damage(target, weapon.damage, this.attackBonus, { x: unit.facing * weapon.push, y: weapon.id === 'knife' ? 1 : 4 }, false, unit.teamId);
        hits += 1;
        if (weapon.id !== 'drum') break;
      }
      this.view.burst(unit.x + unit.facing, unit.y, '#ffcf65', weapon.id === 'drum' ? 28 : 10);
      if (!hits) this.view.floatText(unit.x, unit.y + 1.6, '¡AL AIRE!', '#f6e7cf');
    }
    this.refreshUi();
    return true;
  }

  placePlatform(kind, point) {
    const unit = this.active, size = PLATFORMS[kind];
    if (this.phase !== 'aiming' || unit.acted || !size || this.selectedWeapon !== kind
      || !canPlacePlatform(kind, point, unit, this.units, this.barriers,
        (x, y) => this.terrain.solidAt(x, y), this.waterY)) {
      this.ui.toast('Elegí un espacio libre dentro del radio de colocación.');
      return false;
    }
    if (this.barriers.length >= 64 || !spendItem(unit, this.units, this.lineClear, kind)) return false;
    const { x, y, tilt = 0 } = point;
    const angle = platformRotation(tilt);
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(angle));
    const colliders = platformParts(kind).map(part => this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(part.width / 2, part.height / 2).setTranslation(part.x, part.y).setFriction(0.9), body));
    const team = this.teamFor(unit.teamId), color = team.accent, teamColor = team.color;
    const mesh = this.view.createPlatform?.(kind, color, teamColor, team.pattern) || this.view.createProp(kind, color);
    mesh.position.set(x, y, 1.4);
    mesh.rotation.z = angle;
    this.view.scene.add(mesh);
    this.barriers.push({ id: ++this.entitySerial, kind, x, y, tilt, body, collider: colliders[0], colliders, mesh, color, teamColor, pattern: team.pattern, health: size.health });
    unit.acted = true;
    this.timeLeft = Math.min(this.timeLeft, RULES.retreatSeconds);
    this.lastUnits.set(unit.teamId, unit.id);
    this.setTrajectory([]);
    this.emit('shot', { weapon: kind, x, y });
    this.ui.toast(kind === 'flag' ? 'Bandera colocada. No termines el turno encima.' : 'Valla colocada.');
    this.refreshUi();
    return true;
  }

  breakOccupiedFlags() {
    const unit = this.active;
    if (!isAlive(unit) || !unit.body) return false;
    if (!unit.grounded) return false;
    const feet = { x: unit.x, y: unit.y - RULES.unitHalfHeight };
    const flag = this.barriers.find(item => item.kind === 'flag'
      && platformDistance(item, feet) <= 0.25
      && platformContainsSupport(item, feet));
    if (!flag) return false;
    this.damageBarrier(flag.collider.handle, flag.health);
    unit.body.wakeUp();
    this.ui.toast('¡Se partió la bandera!');
    this.view.burst(flag.x, flag.y, flag.color, 12);
    this.emit('impact', { weapon: 'flag', x: flag.x, y: flag.y, color: flag.color, count: 12 });
    return true;
  }

  damageBarrier(handle, amount) {
    const barrier = this.barriers.find(item => item.colliders.some(collider => collider.handle === handle));
    if (!barrier) return;
    barrier.health -= amount;
    if (barrier.health <= 0) {
      this.world.removeRigidBody(barrier.body);
      this.view.remove(barrier.mesh);
      this.barriers.splice(this.barriers.indexOf(barrier), 1);
    }
  }

  damage(unit, amount, attackBonus = 0, impulse = null, environmental = false, sourceTeamId = null) {
    if (!isAlive(unit)) return;
    const previousHealth = unit.health;
    const defense = environmental ? 0 : formationOf(unit, this.units, this.lineClear).defense;
    const result = damageResult(amount, attackBonus, defense, !environmental && unit.effect === 'bag', unit.shield);
    unit.shield = result.shield;
    unit.health = Math.max(0, unit.health - result.damage);
    this.recordDamage(unit, previousHealth, sourceTeamId);
    if (result.damage > 0) this.emit('damage', { x: unit.x, y: unit.y, amount: Math.round(previousHealth - unit.health) });
    if (result.damage > 0) this.view.floatText(unit.x, unit.y + 1.7, `−${result.damage}`, '#ff795f');
    else if (result.absorbed > 0) this.view.floatText(unit.x, unit.y + 1.7, 'PROTEGIDO', '#8fdddf');
    if (impulse && unit.body) unit.body.applyImpulse(impulse, true);
    if (!isAlive(unit)) this.eliminate(unit);
    this.dirty = true;
  }

  eliminate(unit) {
    unit.health = 0;
    if (!unit.body) return;
    const attacker = unit.lastHit && this.turnSerial - unit.lastHit.turn <= 1 ? this.stats.get(unit.lastHit.teamId) : null;
    if (attacker) attacker.kills += 1;
    const stats = this.stats.get(unit.teamId);
    if (stats && !this.units.some(other => other.teamId === unit.teamId && isAlive(other))) stats.eliminatedAt = this.turnSerial;
    this.view.burst(unit.x, unit.y, this.teamFor(unit.teamId).accent, 18);
    this.emit('eliminate', { x: unit.x, y: unit.y, color: this.teamFor(unit.teamId).accent, teamId: unit.teamId });
    this.view.floatText(unit.x, unit.y + 1.4, 'AFUERA', '#f6e9cb');
    this.colliderUnits.delete(unit.collider.handle);
    this.world.removeRigidBody(unit.body);
    unit.body = null;
    unit.mesh.visible = false;
  }

  detonate(directTarget = null) {
    const projectile = this.projectile;
    if (!projectile) return;
    const { x, y } = projectile.body.translation();
    const { weapon, attackBonus } = projectile;
    const sourceTeamId = this.units.find(unit => unit.id === projectile.shooterId)?.teamId;
    this.world.removeRigidBody(projectile.body);
    this.view.remove(projectile.mesh);
    this.projectile = null;
    // Freeze each target's defense before the explosion changes the terrain or formation.
    const targets = this.units.filter(isAlive).map(unit => ({ unit, distance: Math.hypot(unit.x - x, unit.y - y), defense: formationOf(unit, this.units, this.lineClear).defense }));
    for (const { unit, distance, defense } of targets) {
      if (distance > weapon.blast + 0.65 && unit !== directTarget) continue;
      const factor = unit === directTarget ? 1 : Math.max(0.3, 1 - distance / (weapon.blast + 0.8));
      const result = damageResult(weapon.damage * factor, attackBonus, defense, unit.effect === 'bag', unit.shield);
      const previousHealth = unit.health;
      unit.shield = result.shield;
      unit.health = Math.max(0, unit.health - result.damage);
      this.recordDamage(unit, previousHealth, sourceTeamId);
      if (result.damage > 0) this.emit('damage', { x: unit.x, y: unit.y, amount: Math.round(previousHealth - unit.health) });
      if (result.damage) this.view.floatText(unit.x, unit.y + 1.7, `−${result.damage}`, '#ff795f');
      const dx = unit.x - x, dy = unit.y - y;
      const length = Math.max(0.4, Math.hypot(dx, dy));
      unit.body.applyImpulse({ x: (dx || (unit.id % 2 ? 0.4 : -0.4)) / length * weapon.push * factor, y: Math.max(0.3, dy / length) * weapon.push * factor + 1.5 }, true);
      if (!isAlive(unit)) this.eliminate(unit);
    }
    if (weapon.crater) this.terrain.destroy(x, y, weapon.crater);
    for (const barrier of [...this.barriers]) {
      if (platformDistance(barrier, { x, y }) < weapon.blast + 1.2) this.damageBarrier(barrier.collider.handle, weapon.damage + (weapon.crater ? 30 : 0));
    }
    if (weapon.id === 'bottle') {
      const mesh = this.view.createProp('bottle');
      mesh.scale.set(1.7, 0.25, 1);
      mesh.position.set(x, y - 0.2, 1.2);
      this.view.scene.add(mesh);
      this.hazards.push({ id: ++this.entitySerial, x, y, sourceTeamId, expires: this.round + 1, mesh, hit: new Set() });
    }
    this.view.burst(x, y, weapon.crater ? '#dfac69' : '#f4ddac', weapon.crater ? 36 : 16);
    this.emit('impact', { weapon: weapon.id, x, y, color: weapon.crater ? '#dfac69' : '#f4ddac', count: weapon.crater ? 36 : 16 });
    this.resolveTimer = 1.7;
    this.dirty = true;
  }

  skip() {
    if (this.phase !== 'aiming') return;
    this.lastUnits.set(this.active.teamId, this.active.id);
    this.endAfterResolve = true;
    this.moveInput = 0;
    this.phase = 'resolving';
    this.resolveTimer = 0.35;
    this.setTrajectory([]);
    this.refreshUi();
  }

  finishTurn() {
    if (this.checkVictory()) return;
    this.turnSerial += 1;
    this.countdownSecond = null;
    this.wind = this.nextWind();
    this.endAfterResolve = false;
    const previous = this.teamIndex;
    this.teamIndex = nextLivingTeam(this.teams, this.units, previous);
    if (this.teamIndex <= previous) {
      this.round += 1;
      this.startRound();
    }
    const team = this.teams[this.teamIndex];
    const roster = this.units.filter(unit => unit.teamId === team.id);
    for (const unit of roster) unit.effect = null;
    const lastIndex = roster.findIndex(unit => unit.id === this.lastUnits.get(team.id));
    const unit = [...roster.slice(lastIndex + 1), ...roster.slice(0, lastIndex + 1)].find(isAlive);
    if (!unit) { this.checkVictory(); return; }
    this.phase = 'aiming';
    this.timeLeft = RULES.turnSeconds;
    this.activate(unit);
    this.turnMessage = '';
    this.emit('turn', { teamId: team.id });
    this.refreshUi();
  }

  checkVictory() {
    if (this.phase === 'victory') return true;
    const living = this.teams.filter(team => this.units.some(unit => unit.teamId === team.id && isAlive(unit)));
    if (living.length > 1) return false;
    this.winner = living[0] ?? { name: 'Empate de aguante', color: '#ffce47' };
    this.phase = 'victory';
    this.moveInput = 0;
    this.setTrajectory([]);
    this.view.setSelection(null, 0, '#ffffff');
    this.view.setAimGuide?.(null);
    this.view.overview();
    this.emit('victory', { teamId: this.winner?.id ?? null });
    this.refreshUi();
    return true;
  }

  planDrop() {
    const choices = [18, 39, 58, 75, 11, 49, 83];
    let x = choices[this.dropSerial % choices.length];
    const ground = this.terrain.heightAt(x);
    if (ground === null) x = 6;
    const kinds = ['ammo', 'choripan', 'bag', 'smoke', 'tools', 'armor'];
    const kind = kinds[this.dropSerial % kinds.length];
    this.plannedDrop = { x, kind, round: this.round + 1 };
    this.announcement = `Próxima ronda: ${pickupNames[kind]} · sector ${x < 29 ? 'izquierdo' : x < 64 ? 'central' : 'derecho'}`;
    this.dropSerial += 1;
  }

  startRound() {
    for (const hazard of [...this.hazards]) {
      if (hazard.expires <= this.round) { this.view.remove(hazard.mesh); this.hazards.splice(this.hazards.indexOf(hazard), 1); }
    }
    for (const item of [...this.loot]) if (this.round - item.round >= 4) this.removeLoot(item);
    if (this.round % 2 === 0 && this.plannedDrop) {
      if (this.loot.length < 3) this.spawnDrop(this.plannedDrop);
      this.plannedDrop = null;
      this.announcement = 'Buscá recursos y reuní a tu barra.';
    } else if (this.round % 2 === 1) this.planDrop();
    if (this.round >= RULES.suddenDeathRound) {
      this.waterY += 1.7;
      this.view.setWaterLevel(this.waterY);
      this.announcement = '¡Sube el agua! Buscá terreno alto.';
    }
  }

  spawnDrop({ x, kind }) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 29).lockRotations().setLinearDamping(2).setCcdEnabled(true));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(0.4, 0.4).setRestitution(0.1).setCollisionGroups(0x0002fffe), body);
    const mesh = this.view.createPickup(kind);
    mesh.position.set(x, 29, 2);
    this.view.scene.add(mesh);
    const ammoId = this.dropSerial % 2 ? 'firecracker' : 'chair';
    this.loot.push({ id: ++this.entitySerial, kind, ammoId, body, mesh, round: this.round });
    this.ui.toast(`¡Llegó ${pickupNames[kind].toLowerCase()}!`);
  }

  removeLoot(item) {
    this.world.removeRigidBody(item.body);
    this.view.remove(item.mesh);
    this.loot.splice(this.loot.indexOf(item), 1);
  }

  collectLoot() {
    for (const item of [...this.loot]) {
      const position = item.body.translation();
      if (position.y < this.waterY || position.x < -2 || position.x > 90) { this.removeLoot(item); continue; }
      const unit = this.units.find(unit => isAlive(unit) && crateTouchesUnit(position, unit));
      if (!unit) continue;
      let label = pickupNames[item.kind];
      if (item.kind === 'armor') unit.shield = Math.max(unit.shield, 20);
      else {
        const id = item.kind === 'ammo' ? item.ammoId
          : item.kind === 'tools' ? 'flag' : item.kind;
        unit.inventory[id] = (unit.inventory[id] ?? 0) + 1;
        label = ITEMS[id].name.toUpperCase();
      }
      this.view.floatText(unit.x, unit.y + 1.6, `+ ${label}`, '#ffe096');
      this.emit('pickup', { x: unit.x, y: unit.y, label });
      this.ui.toast(`${unit.name} recogió ${label.toLowerCase()}.`);
      this.removeLoot(item);
      this.dirty = true;
    }
  }

  togglePause() {
    if (this.phase === 'paused') this.phase = this.beforePause;
    else if (this.phase === 'aiming' || this.phase === 'resolving') { this.beforePause = this.phase; this.phase = 'paused'; this.moveInput = 0; }
    this.refreshUi();
  }

  // One-way unit support: only the upper/moving body is corrected. Weapon
  // impulses still act normally; walking cannot transfer force to another unit.
  resolveUnitSupports(previous) {
    const living = this.units.filter(candidate => candidate.body && isAlive(candidate));
    const supported = new Set();
    const width = RULES.unitRadius * 2, height = RULES.unitHalfHeight * 2;
    const ordered = [...living].sort((a, b) => previous.get(a).y - previous.get(b).y);
    for (const candidate of ordered) {
      const before = previous.get(candidate), position = candidate.body.translation();
      const velocity = candidate.body.linvel();
      const walking = candidate === this.active && this.phase === 'aiming' && this.moveInput
        && candidate.grounded && !candidate.jumping;
      let support = null;
      for (const other of living) {
        if (other === candidate) continue;
        const lower = other.body.translation(), prior = previous.get(other);
        const dx = Math.abs(position.x - lower.x);
        if (dx >= width) continue;
        const top = lower.y + height;
        if (position.y > top + 0.02) continue;
        const fromAbove = before.y >= prior.y + height - 0.12 && velocity.y <= 0.5;
        const stepUp = walking && before.y >= prior.y - 0.35
          && dx <= Math.abs(before.x - prior.x) + 0.001;
        if (!fromAbove && !stepUp) continue;
        if (!support || top > support.y) support = { x: position.x, y: top, stepUp };
      }
      if (!support) continue;
      // Do not climb through fixed terrain or a platform ceiling.
      if (this.world.intersectionWithShape(support, 0, this.unitClearance, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC)) {
        if (support.stepUp) {
          candidate.body.setTranslation({ x: before.x, y: position.y }, true);
          candidate.body.setLinvel({ x: 0, y: velocity.y }, true);
        }
        continue;
      }
      if (position.y < support.y) candidate.body.setTranslation({ x: support.x, y: support.y }, true);
      if (velocity.y < 0) candidate.body.setLinvel({ x: velocity.x, y: 0 }, true);
      supported.add(candidate);
    }
    return supported;
  }

  fixedUpdate() {
    const unit = this.active;
    if (this.phase === 'aiming' && isAlive(unit) && unit.body) {
      const velocity = unit.body.linvel();
      const target = this.moveInput * movementSpeed(unit);
      const rate = this.moveInput
        ? (unit.grounded ? RULES.groundAcceleration : RULES.airAcceleration)
        : (unit.grounded ? RULES.groundBraking : RULES.airBraking);
      const change = clamp(target - velocity.x, -rate * RULES.fixedStep, rate * RULES.fixedStep);
      if (Math.abs(change) > 0.0001) unit.body.setLinvel({ x: velocity.x + change, y: velocity.y }, true);
      if (this.moveInput) unit.moved = true;
    }
    if (this.projectile) {
      const body = this.projectile.body, velocity = body.linvel();
      body.setLinvel({ x: velocity.x + windAcceleration(this.wind, this.projectile.weapon) * RULES.fixedStep, y: velocity.y }, true);
    }
    const previous = new Map(this.units.filter(candidate => candidate.body && isAlive(candidate))
      .map(candidate => [candidate, candidate.body.translation()]));
    this.world.step(this.events);
    this.physicsSteps += 1;
    const collisions = [];
    this.events.drainCollisionEvents((a, b, started) => { if (started) collisions.push([a, b]); });
    for (const [a, b] of collisions) {
      const projectile = this.projectile;
      if (!projectile) break;
      const handle = projectile.collider.handle;
      if (a !== handle && b !== handle) continue;
      const other = a === handle ? b : a;
      const target = this.colliderUnits.get(other);
      if (target?.id === projectile.shooterId && projectile.time < 0.12) continue;
      if (projectile.weapon.id === 'tire' && !target && projectile.bounces < 3) { projectile.bounces += 1; continue; }
      this.detonate(target);
    }

    const supported = this.resolveUnitSupports(previous);
    for (const candidate of this.units) {
      if (!candidate.body || !isAlive(candidate)) continue;
      const position = candidate.body.translation();
      candidate.x = position.x;
      candidate.y = position.y;
      const velocity = candidate.body.linvel();
      // Probe under the capsule's center and shoulders. A single vertical ray
      // can miss the uphill contact on a sloped surface.
      const grounded = supported.has(candidate) || (velocity.y < 1 && [0, -RULES.unitRadius * 0.65, RULES.unitRadius * 0.65].some(dx => {
        const ray = new RAPIER.Ray({ x: candidate.x + dx, y: candidate.y - 0.42 }, { x: 0, y: -1 });
        const hit = this.world.castRayAndGetNormal(ray, 0.47, true, undefined, 0x0001ffff, candidate.collider, candidate.body);
        return Boolean(hit && hit.normal.y >= 0.45);
      }));
      candidate.peak = Math.max(candidate.peak, candidate.y);
      if (grounded && !candidate.grounded) {
        const drop = candidate.peak - candidate.y;
        if (drop > 4.1) this.damage(candidate, (drop - 4.1) * 7, 0, null, true,
          candidate.lastHit && this.turnSerial - candidate.lastHit.turn <= 1 ? candidate.lastHit.teamId : null);
        candidate.peak = candidate.y;
        candidate.jumping = false;
      }
      if (grounded) candidate.peak = candidate.y;
      candidate.grounded = grounded;
      if (candidate.x < -2 || candidate.x > 90 || candidate.y < this.waterY + 0.1) this.eliminate(candidate);
    }
    for (const hazard of this.hazards) {
      for (const target of this.units) {
        if (!isAlive(target) || hazard.hit.has(target.id) || Math.hypot(target.x - hazard.x, target.y - hazard.y) > 1.7) continue;
        hazard.hit.add(target.id);
        this.damage(target, 8, 0, null, true, hazard.sourceTeamId);
      }
    }
    this.collectLoot();
  }

  update(dt, elapsed = dt) {
    // The turn clock follows elapsed time, not the rendering/physics frame rate.
    // Physics stays bounded and continues resolving before advancing the turn.
    elapsed = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
    dt = Math.max(0, Math.min(dt, RULES.maxPhysicsFrame));
    this.clock += dt;
    if (this.phase === 'aiming' || this.phase === 'resolving') {
      this.matchElapsed += elapsed;
      this.accumulator += dt;
      while (this.accumulator >= RULES.fixedStep) {
        this.fixedUpdate();
        this.accumulator -= RULES.fixedStep;
      }
      if (this.projectile) {
        const projectile = this.projectile;
        projectile.time += dt;
        const p = projectile.body.translation();
        projectile.mesh.position.set(p.x, p.y, 2.2);
        projectile.mesh.rotation.z = projectile.body.rotation();
        if (projectile.time > 7 || p.y < this.waterY || p.x < -8 || p.x > 96) this.detonate();
      }
      if (this.phase === 'aiming') {
        this.timeLeft = Math.max(0, this.timeLeft - elapsed);
        const second = Math.ceil(this.timeLeft);
        if (second >= 1 && second <= 5 && second !== this.countdownSecond && isAlive(this.active)) {
          this.countdownSecond = second;
          this.emit('countdown', { teamId: this.active.teamId, second });
        }
        const livingTeams = new Set(this.units.filter(isAlive).map(unit => unit.teamId));
        if (this.timeLeft === 0 || !isAlive(this.active) || livingTeams.size < 2) this.skip();
      } else if (this.phase === 'resolving' && !this.projectile) {
        this.resolveTimer -= dt;
        if (this.resolveTimer <= 0) {
          const settled = this.units.filter(isAlive).every(unit => unit.grounded
            && Math.hypot(unit.body.linvel().x, unit.body.linvel().y) < 0.35);
          // Let falling units finish resolving, with at most three extra seconds.
          if (settled || this.resolveTimer <= -3) {
            if (this.endAfterResolve || this.timeLeft <= 0 || !isAlive(this.active)) {
              // A flag can break and trigger another fall before the turn advances.
              this.endAfterResolve = true;
              if (this.breakOccupiedFlags()) this.resolveTimer = 0.5;
              else this.finishTurn();
            } else if (!this.checkVictory()) {
              this.phase = 'aiming';
              this.move(this.moveInput);
              this.turnMessage = '';
              this.refreshUi();
            }
          }
        }
      }
    }
    this.drawUnits();
    for (const item of this.loot) {
      const position = item.body.translation();
      item.mesh.position.set(position.x, position.y, 2);
    }
    this.uiClock += dt;
    if (this.uiClock > 0.08 || this.dirty) {
      this.updateTrajectory();
      this.refreshUi();
      this.uiClock = 0;
      this.dirty = false;
    }
  }

  drawUnits() {
    for (const unit of this.units) {
      if (!isAlive(unit)) continue;
      const buff = formationOf(unit, this.units, this.lineClear);
      this.view.updateUnit(unit.mesh, {
        x: unit.x, y: unit.y - RULES.unitHalfHeight, health: unit.health,
        facing: unit.facing, walking: unit === this.active && this.phase === 'aiming' && this.moveInput !== 0,
        active: unit === this.active && this.phase === 'aiming', buff: buff.attack,
        shield: unit.shield, effect: unit.effect, time: this.clock, name: unit.name, weapon: unit.selectedWeapon,
        neighbors: buff.neighbors,
      });
    }
    if (this.active && isAlive(this.active) && this.phase === 'aiming') {
      this.view.setSelection({ x: this.active.x, y: this.active.y - RULES.unitHalfHeight }, RULES.allyRadius, this.teamFor(this.active.teamId).accent);
    } else this.view.setSelection(null, 0, '#ffffff');
  }

  updateTrajectory() {
    const weapon = ITEMS[this.selectedWeapon];
    const guide = this.phase === 'aiming' ? aimGuide(this.active, weapon, this.angle, this.power) : null;
    this.view.setAimGuide?.(guide);
    if (!guide?.trajectory) { this.setTrajectory([]); return; }
    const direction = this.shotVector(), origin = this.shotOrigin();
    const points = [origin];
    if (weapon.type === 'projectile' && this.power === 0) {
      this.setTrajectory([origin, { x: origin.x + direction.x * 3, y: origin.y + direction.y * 3 }]);
      return;
    }
    if (weapon.type === 'ray') {
      const hit = this.world.castRay(new RAPIER.Ray(origin, direction), 60, true, undefined, undefined, this.active.collider, this.active.body);
      const distance = Math.min(hit?.timeOfImpact ?? 60, 14);
      points.push({ x: origin.x + direction.x * distance, y: origin.y + direction.y * distance });
    } else {
      const speed = projectileSpeed(weapon, this.power);
      const limit = 100;
      for (let i = 1; i <= limit; i += 1) {
        const t = i * 0.065;
        const point = projectilePoint(origin, direction, speed, this.wind, weapon, t);
        const prior = points.at(-1);
        const length = Math.hypot(point.x - prior.x, point.y - prior.y);
        const hit = this.world.castRay(new RAPIER.Ray(prior, { x: (point.x - prior.x) / length, y: (point.y - prior.y) / length }), length, true, undefined, undefined, this.active.collider, this.active.body);
        points.push(point);
        if (hit || point.y < this.waterY || point.x < 0 || point.x > 88) break;
      }
    }
    this.setTrajectory(points, '#bcdfba');
  }

  snapshot() {
    const unit = this.active;
    const playable = this.phase === 'aiming' && isAlive(unit);
    const buff = unit && isAlive(unit) ? formationOf(unit, this.units, this.lineClear) : { attack: 0, defense: 0, neighbors: 0 };
    return {
      phase: this.phase, round: this.round, turn: this.turnSerial, teamIndex: this.teamIndex, leaderboard: this.leaderboard(),
      teams: this.teams.map(team => ({ ...team, alive: this.units.filter(unit => unit.teamId === team.id && isAlive(unit)).length,
        totalHealth: this.units.filter(unit => unit.teamId === team.id).reduce((sum, unit) => sum + unit.health, 0) })),
      timeLeft: this.timeLeft, matchElapsed: this.matchElapsed, wind: this.wind, movementOpen: this.movementOpen(),
      active: unit ? { id: unit.id, name: unit.name, teamId: unit.teamId, health: unit.health, shield: unit.shield, speed: movementSpeed(unit),
        grounded: unit.grounded, jumping: unit.jumping, buff, consumed: unit.consumed, moved: unit.moved, acted: unit.acted, effect: unit.effect, x: unit.x, y: unit.y } : null,
      units: this.units.map(candidate => ({ id: candidate.id, name: candidate.name, teamId: candidate.teamId, health: candidate.health,
        x: candidate.x, y: candidate.y, active: candidate === unit, selectedWeapon: candidate.selectedWeapon,
        selectable: playable && !unit.moved && !unit.consumed && !unit.acted && this.selectable(candidate) })),
      selectedWeapon: this.selectedWeapon,
      inventory: WEAPONS.map(item => { const stock = inventoryFor(unit, this.units, this.lineClear, item.id);
        return { ...item, count: stock.count, ownCount: stock.ownCount, borrowed: stock.borrowed, available: playable && !unit.acted && stock.count > 0 }; }),
      consumables: CONSUMABLES.map(item => ({ ...item, count: inventoryFor(unit, this.units, this.lineClear, item.id).count,
        available: playable && canConsume(unit, item.id) && inventoryFor(unit, this.units, this.lineClear, item.id).count > 0 })),
      angle: this.angle, power: this.power, announcement: this.announcement, turnMessage: this.turnMessage,
      winner: this.winner, terrainArea: this.terrain.area, projectile: !!this.projectile,
      physicsSteps: this.physicsSteps, pickups: this.loot.length, waterY: this.waterY,
    };
  }

  refreshUi() { this.ui.render(this.snapshot()); }
}
