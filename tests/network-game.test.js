import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.js';
import { applyPlayerCommand } from '../src/commands.js';
import { makeMatchFrame } from '../src/match-frame.js';
import { platformContains, platformBlocksSegment } from '../src/rules.js';
import { RULES, TEAMS, ITEMS, windAcceleration, projectilePoint, aimGuide, adjustElevation, pullbackAim, platformBoxes } from '../src/config.js';

await RAPIER.init();

function fixture(t, teamIds = [3, 1]) {
  const noop = () => {};
  const view = {
    scene: new THREE.Scene(), createUnit: () => new THREE.Group(), createPickup: () => new THREE.Group(),
    createProp: () => new THREE.Group(), remove: mesh => mesh.removeFromParent(),
    setWaterLevel: noop, overview: noop, updateUnit: noop, setSelection: noop,
    setTrajectory: noop, floatText: noop, burst: noop,
  };
  const game = new Game(view, { render: noop, toast: noop }, () => {}, () => 0.999999);
  game.reset(teamIds.map(teamId => ({ id: `player-${teamId}`, name: `Jugador ${teamId}`, teamId })), true);
  t.after(() => { game.terrain.dispose(); game.events.free(); game.world.free(); });
  return game;
}

function settle(game) {
  for (let i = 0; i < 600 && game.phase === 'resolving'; i++) game.update(RULES.fixedStep);
  assert.notEqual(game.phase, 'resolving', 'resolution must eventually finish');
}

function commandState(game) {
  return { active: game.active.id, phase: game.phase, turn: game.turnSerial, angle: game.angle,
    power: game.power, moveInput: game.moveInput, selectedWeapon: game.selectedWeapon,
    projectile: game.projectile?.id ?? null, events: game.effectEvents.length,
    units: game.units.map(unit => ({ id: unit.id, health: unit.health,
      consumed: unit.consumed, moved: unit.moved, inventory: { ...unit.inventory },
      position: unit.body?.translation(), velocity: unit.body?.linvel() })) };
}

test('nonconsecutive clubs preserve identities and rotate all four units without rerandomizing spawns', t => {
  const game = fixture(t);
  game.spawnRandom = () => assert.fail('spawn randomization must only run at match start');
  assert.deepEqual(game.teams.map(team => [team.id, team.playerId, team.playerName]), [
    [3, 'player-3', 'Jugador 3'], [1, 'player-1', 'Jugador 1'],
  ]);
  assert.equal(game.units.length, 8);
  for (const teamId of [3, 1]) {
    assert.deepEqual(game.units.filter(unit => unit.teamId === teamId).map(unit => unit.index), [0, 1, 2, 3]);
  }
  const starts = new Map([[3, []], [1, []]]);
  for (let turn = 1; turn <= 10; turn++) {
    const teamId = turn % 2 ? 3 : 1;
    assert.equal(game.phase, 'aiming');
    assert.equal(game.turnSerial, turn);
    assert.equal(game.teams[game.teamIndex].id, teamId);
    assert.equal(game.active.teamId, teamId);
    starts.get(teamId).push(game.active.index);
    assert.equal(applyPlayerCommand(game, teamId, { type: 'skip', turn }), true);
    settle(game);
  }
  assert.deepEqual([...starts.values()], [[0, 1, 2, 3, 0], [0, 1, 2, 3, 0]]);
  assert.equal(game.turnSerial, 11);
});

test('the host rejects foreign, stale and non-movement resolving-turn commands while a valid shot spends ammo once', t => {
  const game = fixture(t);
  const original = commandState(game);
  const attempts = [
    { type: 'move', direction: 1 },
    { type: 'jump' },
    { type: 'aim', angle: 160, power: 90 },
    { type: 'fire', weapon: 'chair', angle: 138, power: 64 },
    { type: 'consume', id: 'bag' },
    { type: 'skip' },
  ];
  for (const [teamId, turn] of [[1, 1], [3, 0], [3, 2]]) {
    for (const command of attempts) {
      assert.equal(applyPlayerCommand(game, teamId, { ...command, turn }), false);
      assert.deepEqual(commandState(game), original, 'rejected input cannot mutate host state');
    }
  }
  assert.equal(applyPlayerCommand(game, 3, { type: 'aim', turn: 1, angle: NaN, power: 40 }), false);
  assert.deepEqual(commandState(game), original);

  const own = game.units.find(unit => unit.teamId === 3 && unit.index === 1);
  const rival = game.units.find(unit => unit.teamId === 1);
  applyPlayerCommand(game, 3, { type: 'unit', turn: 1, id: rival.id });
  assert.equal(game.active.id, original.active, 'a player cannot select an opposing unit');
  assert.equal(applyPlayerCommand(game, 3, { type: 'unit', turn: 1, id: own.id }), true);
  assert.equal(game.active, own);
  const x = own.x;
  assert.equal(applyPlayerCommand(game, 3, { type: 'move', turn: 1, direction: 1 }), true);
  for (let i = 0; i < 15; i++) game.update(RULES.fixedStep);
  applyPlayerCommand(game, 3, { type: 'move', turn: 1, direction: 0 });
  assert.ok(own.x > x + 0.1, 'valid movement reaches the authoritative physics body');
  applyPlayerCommand(game, 3, { type: 'unit', turn: 1, id: original.active });
  assert.equal(game.active, own, 'moving locks the selected unit for this turn');

  const ammo = own.inventory.chair;
  const fire = { type: 'fire', turn: 1, weapon: 'chair', angle: 138, power: 64 };
  assert.equal(applyPlayerCommand(game, 3, fire), true);
  assert.equal(game.phase, 'resolving');
  assert.equal(own.inventory.chair, ammo - 1);
  assert.equal(game.projectile.shooterId, own.id);
  assert.ok(game.projectile.body.linvel().x < 0);
  const fired = commandState(game);
  assert.equal(applyPlayerCommand(game, 3, fire), false);
  assert.equal(applyPlayerCommand(game, 1, { type: 'move', turn: 1, direction: 1 }), false);
  assert.equal(applyPlayerCommand(game, 3, { type: 'move', turn: 0, direction: 1 }), false);
  assert.equal(applyPlayerCommand(game, 3, { type: 'jump', turn: 1 }), false);
  assert.equal(applyPlayerCommand(game, 1, fire), false);
  assert.deepEqual(commandState(game), fired);
  assert.equal(game.effectEvents.filter(event => event.type === 'shot').length, 1);
});

test('leaderboards count actual enemy health loss and unique kills, excluding friendly damage and overkill', t => {
  const game = fixture(t);
  const target = game.units.find(unit => unit.teamId === 1);
  const friendly = game.units.find(unit => unit.teamId === 3 && unit !== game.active);
  target.shield = 12;
  game.damage(target, 50, 0, null, false, 3);
  const actualDamage = 100 - target.health;
  assert.ok(actualDamage > 0 && actualDamage < 50, 'shield and formation reduce real damage');
  assert.equal(game.stats.get(3).damage, actualDamage);
  assert.equal(target.shield, 0);
  assert.equal(game.stats.get(3).kills, 0);

  game.damage(friendly, 1000, 0, null, false, 3);
  assert.equal(friendly.health, 0);
  assert.equal(game.stats.get(3).damage, actualDamage);
  assert.equal(game.stats.get(3).kills, 0, 'friendly eliminations never add kills');

  game.damage(target, 1000, 0, null, false, 3);
  assert.equal(target.health, 0);
  assert.equal(target.body, null);
  assert.equal(game.stats.get(3).damage, 100, 'overkill cannot score health the target never had');
  assert.equal(game.stats.get(3).kills, 1);
  const eliminations = game.effectEvents.filter(event => event.type === 'eliminate').length;
  game.eliminate(target);
  game.damage(target, 1000, 0, null, false, 3);
  assert.equal(game.stats.get(3).kills, 1);
  assert.equal(game.effectEvents.filter(event => event.type === 'eliminate').length, eliminations);

  const rows = game.leaderboard();
  assert.deepEqual(rows.map(({ rank, teamId, playerName, alive, totalHealth, kills, damage }) =>
    ({ rank, teamId, playerName, alive, totalHealth, kills, damage })), [
    { rank: 1, teamId: 3, playerName: 'Jugador 3', alive: 3, totalHealth: 300, kills: 1, damage: 100 },
    { rank: 2, teamId: 1, playerName: 'Jugador 1', alive: 3, totalHealth: 300, kills: 0, damage: 0 },
  ]);
});

test('forfeits remove the departed roster, advance play and rank later eliminations ahead of earlier ones', t => {
  const game = fixture(t, [3, 1, 2]);
  game.damage(game.active, 25, 0, null, false, 1);
  const damage = game.stats.get(1).damage;
  assert.ok(damage > 0);
  game.forfeitTeam(3);
  assert.equal(game.stats.get(3).disconnected, true);
  assert.equal(game.stats.get(3).eliminatedAt, 1);
  assert.ok(game.units.filter(unit => unit.teamId === 3).every(unit => unit.health === 0 && unit.body === null));
  assert.equal(game.stats.get(1).kills, 0, 'disconnecting does not credit the previous attacker with kills');
  assert.equal(game.stats.get(1).damage, damage);
  const events = game.effectEvents.length;
  game.forfeitTeam(3);
  assert.equal(game.effectEvents.length, events, 'duplicate departure notifications are harmless');
  settle(game);
  assert.equal(game.phase, 'aiming');
  assert.equal(game.active.teamId, 1);
  assert.equal(game.turnSerial, 2);
  game.forfeitTeam(2);
  settle(game);
  assert.equal(game.phase, 'victory');
  assert.equal(game.winner.id, 1);
  const rows = game.leaderboard();
  assert.deepEqual(rows.map(row => [row.rank, row.teamId, row.alive, row.disconnected]), [
    [1, 1, 4, false], [2, 2, 0, true], [3, 3, 0, true],
  ]);
  assert.ok(rows[1].eliminatedAt > rows[2].eliminatedAt);
  assert.equal(rows[0].totalHealth, 400);
  assert.equal(rows[0].kills, 0);
});

test('network frames preserve real crater geometry, projectile identity and infinite ammo through JSON', t => {
  const game = fixture(t);
  game.spawnDrop(game.plannedDrop);
  const before = makeMatchFrame(game);
  const area = game.terrain.area;
  assert.equal(before.ui.inventory.find(item => item.id === 'brick').count, '∞');
  assert.equal(before.ui.inventory.find(item => item.id === 'stick').ownCount, '∞');
  assert.ok(game.units.every(unit => unit.inventory.firecracker === 20));
  assert.equal(before.ui.inventory.find(item => item.id === 'firecracker').ownCount, 20);
  assert.equal(before.loot.length, 1);
  assert.equal(applyPlayerCommand(game, 3, {
    type: 'fire', turn: 1, weapon: 'firecracker', angle: 42, power: 60,
  }), true);
  const flying = makeMatchFrame(game);
  assert.equal(flying.projectile.id, game.projectile.id);
  assert.equal(flying.projectile.kind, 'firecracker');
  assert.equal(flying.ui.inventory.find(item => item.id === 'firecracker').ownCount, 19);
  assert.equal(flying.projectile.color, TEAMS.find(team => team.id === 3).accent);
  assert.ok(flying.projectile.vx > 0 && flying.projectile.vy > 0);
  game.projectile.body.setTranslation({ x: 6, y: 10 }, true);
  game.detonate();
  assert.ok(game.terrain.area < area);
  assert.equal(game.terrain.solidAt(6, 10), false);
  const after = makeMatchFrame(game, { 'player-1': 7 }, { 'player-1': 'Recibido' });
  assert.equal(after.terrain.revision, before.terrain.revision + 1);
  assert.notDeepEqual(after.terrain.polygons, before.terrain.polygons);
  assert.equal(after.projectile, null);

  function finiteNumbers(value) {
    if (typeof value === 'number') assert.ok(Number.isFinite(value), 'wire numbers must never become JSON null');
    else if (value && typeof value === 'object') Object.values(value).forEach(finiteNumbers);
  }
  for (const frame of [before, flying, after]) {
    finiteNumbers(frame);
    const decoded = JSON.parse(JSON.stringify(frame));
    assert.deepEqual(decoded.terrain, frame.terrain);
    assert.equal(decoded.ui.inventory.find(item => item.id === 'brick').count, '∞');
    assert.equal(decoded.ui.inventory.find(item => item.id === 'brick').ownCount, '∞');
    assert.ok(decoded.ui.inventory.every(item => item.count !== null && item.ownCount !== null));
    assert.deepEqual(decoded.units.map(unit => unit.teamId), game.units.map(unit => unit.teamId));
    assert.equal(decoded.turn, game.turnSerial);
  }
  assert.deepEqual(after.terrain.polygons, game.terrain.polygons);
  assert.deepEqual(after.acks, { 'player-1': 7 });
  assert.deepEqual(after.feedback, { 'player-1': 'Recibido' });
  assert.equal(new Set(after.events.map(event => event.id)).size, after.events.length);
  assert.equal(after.events.filter(event => event.type === 'shot').length, 1);
  assert.equal(after.events.filter(event => event.type === 'impact').length, 1);
});

test('one attack caps the remaining control window at three seconds and still permits movement', t => {
  const game = fixture(t), unit = game.active, turn = game.turnSerial;
  game.selectWeapon('stick');
  game.fire();
  assert.equal(game.timeLeft, RULES.retreatSeconds);
  settle(game);
  assert.equal(game.turnSerial, turn);
  assert.equal(game.active, unit);
  assert.equal(game.timeLeft, RULES.retreatSeconds);
  assert.equal(applyPlayerCommand(game, unit.teamId, { type: 'fire', turn, angle: 42, power: 40, weapon: 'stick' }), false);
  game.move(1);
  for (let i = 0; i < 8; i++) game.update(RULES.fixedStep);
  assert.ok(unit.body.linvel().x > 0);
  assert.ok(game.timeLeft < RULES.retreatSeconds);
  game.move(0);
  for (let i = 0; i < 400 && game.turnSerial === turn; i++) game.update(RULES.fixedStep);
  assert.equal(game.turnSerial, turn + 1);
});

test('held movement resumes after attack resolution, but releasing during resolution stops it', t => {
  for (const release of [false, true]) {
    const game = fixture(t), unit = game.active, turn = game.turnSerial;
    const move = direction => applyPlayerCommand(game, unit.teamId, { type: 'move', turn, direction });
    game.selectWeapon('stick');
    assert.equal(move(1), true);
    game.fire();
    assert.equal(game.phase, 'resolving');
    assert.equal(game.moveInput, 1);
    assert.equal(move(1), true, 'the host accepts movement refreshes during resolution');
    if (release) assert.equal(move(0), true);
    settle(game);
    assert.equal(game.active, unit);
    assert.equal(game.turnSerial, turn);
    assert.equal(game.moveInput, release ? 0 : 1);
    for (let i = 0; i < 8; i++) game.update(RULES.fixedStep);
    if (!release) assert.ok(unit.body.linvel().x > 0);
    game.skip();
    assert.equal(move(1), false, 'closed turns cannot queue movement');
    settle(game);
    assert.equal(game.moveInput, 0, 'input cannot leak into the next turn');
  }
});

test('light projectiles drift more than heavy ones and wind is shared in the frame', t => {
  const game = fixture(t);
  game.wind = 1;
  assert.ok(windAcceleration(game.wind, ITEMS.firecracker) > windAcceleration(game.wind, ITEMS.tire));
  const origin = {x: 0, y: 0}, direction = {x: 0, y: 1};
  assert.ok(projectilePoint(origin, direction, 10, game.wind, ITEMS.firecracker, 2).x > projectilePoint(origin, direction, 10, game.wind, ITEMS.tire, 2).x);
  assert.equal(makeMatchFrame(game).ui.wind, 1);
});

test('platform placement rejects distant coordinates without using inventory; placed flags replicate and break on turn end', t => {
  const game = fixture(t), unit = game.active;
  game.selectWeapon('flag');
  const ammo = unit.inventory.flag;
  assert.equal(game.placePlatform('flag', {x: 100, y: 100}), false);
  assert.equal(unit.inventory.flag, ammo);
  const point = {x: unit.x, y: unit.y + 2.5};
  assert.equal(game.placePlatform('flag', point), true);
  assert.equal(unit.inventory.flag, ammo - 1);
  assert.equal(makeMatchFrame(game).barriers[0].kind, 'flag');
  unit.body.setTranslation({x: point.x + 0.69, y: point.y + 1.34 + RULES.unitHalfHeight}, true);
  unit.body.setLinvel({x: 0, y: 0}, true);
  Object.assign(unit, unit.body.translation()); unit.grounded = true;
  assert.equal(game.breakOccupiedFlags(), true);
  assert.equal(game.barriers.length, 0);
});

test('a supply crate touching a unit grants its contents without damage or a physical shove', t => {
  const game = fixture(t), unit = game.active;
  const before = unit.health, ammo = unit.inventory.chair;
  game.spawnDrop({x: unit.x, kind: 'ammo'});
  const crate = game.loot.at(-1); crate.ammoId = 'chair';
  crate.body.setTranslation({x: unit.x, y: unit.y + 1}, true);
  game.fixedUpdate();
  assert.equal(game.loot.length, 0);
  assert.equal(unit.health, before);
  assert.equal(unit.inventory.chair, ammo + 1);
});

test('a fence stays after the active unit ends its turn on top', t => {
  const game = fixture(t), unit = game.active;
  unit.inventory.barrier = 1;
  game.selectWeapon('barrier');
  const point = {x: unit.x, y: unit.y + 2.5};
  assert.equal(game.placePlatform('barrier', point), true);
  unit.body.setTranslation({x: point.x, y: point.y + 0.6 + RULES.unitHalfHeight}, true);
  unit.body.setLinvel({x: 0, y: 0}, true);
  Object.assign(unit, unit.body.translation()); unit.grounded = true;
  assert.equal(game.breakOccupiedFlags(), false);
  game.skip();
  settle(game);
  assert.equal(game.barriers.length, 1);
  assert.equal(game.barriers[0].kind, 'barrier');
});

test('the retreat window never extends the current clock', t => {
  const game = fixture(t);
  game.timeLeft = 0.5;
  game.selectWeapon('stick');
  game.fire();
  assert.equal(game.timeLeft, 0.5);
  settle(game);
  assert.equal(game.timeLeft, 0.5);
});

test('tool placement also caps the remaining clock and automatically ends the turn', t => {
  const game = fixture(t), unit = game.active, turn = game.turnSerial;
  game.selectWeapon('barrier');
  unit.inventory.barrier = 1;
  game.selectWeapon('barrier');
  assert.equal(game.placePlatform('barrier', { x: unit.x, y: unit.y + 2.5 }), true);
  assert.equal(game.timeLeft, RULES.retreatSeconds);
  for (let i = 0; i < 400 && game.turnSerial === turn; i++) game.update(RULES.fixedStep);
  assert.equal(game.turnSerial, turn + 1);
});

test('closing the retreat window waits for a flag to break and its occupant to fall', t => {
  const game = fixture(t), unit = game.active, turn = game.turnSerial;
  game.selectWeapon('flag');
  const p = { x: unit.x, y: unit.y + 2.5 };
  assert.equal(game.placePlatform('flag', p), true);
  unit.body.setTranslation({ x: p.x + 0.69, y: p.y + 1.34 + RULES.unitHalfHeight }, true);
  unit.body.setLinvel({ x: 0, y: 0 }, true);
  Object.assign(unit, unit.body.translation());
  unit.grounded = true;
  game.timeLeft = RULES.fixedStep;
  game.update(RULES.fixedStep);
  for (let i = 0; i < 240 && game.barriers.length; i++) game.update(RULES.fixedStep);
  assert.equal(game.barriers.length, 0);
  assert.equal(game.turnSerial, turn, 'breaking support must precede advancement');
  settle(game);
  assert.equal(game.turnSerial, turn + 1);
});

test('normal aim shows a power-scaled cone; smoke replaces it with trajectory', t => {
  const game = fixture(t), unit = game.active;
  game.selectWeapon('chair');
  const weapon = ITEMS.chair;
  const low = aimGuide(unit, weapon, 42, 15), high = aimGuide(unit, weapon, 42, 85);
  assert.ok(high.length > low.length && high.width > low.width);
  assert.equal(high.trajectory, false);
  game.updateTrajectory();
  assert.equal(game.trajectory.points.length, 0);
  unit.effect = 'smoke';
  assert.equal(aimGuide(unit, weapon, 42, 85).trajectory, true);
  game.updateTrajectory();
  assert.ok(game.trajectory.points.length > 1);
  unit.acted = true;
  game.updateTrajectory();
  assert.equal(game.trajectory.points.length, 0);
  assert.equal(aimGuide(unit, weapon, 42, 85), null);
});

test('calm wind is canonical positive zero on the host and in JSON snapshots', t => {
  const game = fixture(t);
  t.mock.method(Math, 'random', () => 0.499);
  game.wind = game.nextWind();
  assert.equal(Object.is(game.wind, -0), false);
  assert.equal(game.wind, 0);
  assert.equal(JSON.parse(JSON.stringify(makeMatchFrame(game))).ui.wind, game.wind);
});

test('pullback direction depends only on the inverse drag vector in every quadrant', () => {
  for (const anchorAngle of [42, 138, -30, 220]) {
    for (const [x, y, angle] of [[100, 100, 45], [100, -100, -45], [-100, 100, 135], [-100, -100, 225], [100, 0, 0], [-100, 0, 180]]) {
      const result = pullbackAim(x, y, anchorAngle);
      assert.ok(Math.abs(result.angle - angle) < 1e-8);
      assert.equal(result.power, Math.round(Math.hypot(x, y) / 2));
    }
    assert.equal(pullbackAim(0, 100, anchorAngle).angle, 90);
    assert.equal(pullbackAim(0, -100, anchorAngle).angle, -90);
    assert.equal(pullbackAim(0, 100, anchorAngle).power, 50);
    assert.equal(pullbackAim(0, -100, anchorAngle).power, 50);
    for (const angle of [-90, -45, 0, 45, 89, 90, 135, 180, 225, 269]) {
      const rad = angle * Math.PI / 180;
      assert.equal(pullbackAim(Math.cos(rad) * 100, Math.sin(rad) * 100, anchorAngle).power, 50);
    }
    assert.equal(pullbackAim(0, 0, anchorAngle).angle, anchorAngle);
    assert.equal(pullbackAim(0, 0, anchorAngle).power, 0);
    assert.equal(pullbackAim(3, 0, anchorAngle).power, 0);
    assert.equal(pullbackAim(0, 3, anchorAngle).power, 0);
    assert.equal(pullbackAim(0, 250, anchorAngle).power, 100);
  }
});

test('keyboard aiming advances at 70 degrees per second regardless of update rate or facing', () => {
  for (const frames of [5, 30, 120]) {
    for (const [initial, expected] of [[0, 35], [180, 145]]) {
      let angle = initial;
      for (let i = 0; i < frames; i++) angle = adjustElevation(angle, RULES.aimDegreesPerSecond * 0.5 / frames);
      assert.ok(Math.abs(angle - expected) < 1e-8);
    }
  }
  assert.equal(adjustElevation(85, RULES.aimDegreesPerSecond), 89.9);
});

test('flag poles and cloth share physical cover geometry and only accept vertical or diagonal tilt', t => {
  const game = fixture(t), unit = game.active;
  game.selectWeapon('flag');
  const point = { x: unit.x, y: unit.y + 3, tilt: 1 };
  assert.equal(game.placePlatform('flag', { ...point, tilt: 2 }), false);
  assert.equal(game.placePlatform('flag', point), true);
  const flag = game.barriers[0];
  assert.equal(flag.colliders.length, 2);
  assert.ok(Math.abs(flag.body.rotation() + Math.PI / 4) < 0.0001);
  const [pole, cloth] = platformBoxes('flag', point);
  assert.ok(platformContains(flag, pole) && platformContains(flag, cloth));
  assert.ok(platformBlocksSegment(flag, { x: cloth.x - 2, y: cloth.y }, { x: cloth.x + 2, y: cloth.y }));
  game.world.step();
  const hit = game.world.castRay(new RAPIER.Ray({ x: cloth.x + 2, y: cloth.y }, { x: -1, y: 0 }), 2.5, true);
  assert.ok(hit && flag.colliders.some(collider => collider.handle === hit.collider.handle));
  assert.equal(makeMatchFrame(game).barriers[0].tilt, 1);
  game.damageBarrier(flag.colliders[1].handle, 30);
  assert.equal(game.barriers.length, 0);
});

test('weapon choices belong to individual units and are included in authoritative snapshots', t => {
  const game = fixture(t), first = game.active;
  const second = game.units.find(unit => unit.teamId === first.teamId && unit.id !== first.id);
  game.selectWeapon('firecracker');
  assert.equal(first.selectedWeapon, 'firecracker');
  game.selectUnit(second.id);
  assert.equal(game.selectedWeapon, 'chair');
  game.selectWeapon('stick');
  game.selectUnit(first.id);
  assert.equal(game.selectedWeapon, 'firecracker');
  game.finishTurn();
  assert.notEqual(game.active.teamId, first.teamId);
  assert.equal(game.selectedWeapon, 'chair');
  game.selectWeapon('brick');
  game.finishTurn();
  const frame = makeMatchFrame(game);
  assert.equal(frame.units.find(unit => unit.id === first.id).selectedWeapon, 'firecracker');
  assert.equal(frame.units.find(unit => unit.id === second.id).selectedWeapon, 'stick');
});

test('the last five seconds emit one countdown cue per second only while the clock runs', t => {
  const game = fixture(t);
  game.timeLeft = 5.1;
  const teamId = game.active.teamId;
  game.update(0, 0.2);
  game.update(0, 0.1);
  assert.deepEqual(game.effectEvents.filter(event => event.type === 'countdown').map(event => event.second), [5]);
  game.togglePause();
  game.update(0, 1);
  game.togglePause();
  for (let i = 0; i < 4; i++) game.update(0, 1);
  const warnings = game.effectEvents.filter(event => event.type === 'countdown');
  assert.deepEqual(warnings.map(event => event.second), [5, 4, 3, 2, 1]);
  assert.ok(warnings.every(event => event.teamId === teamId));
  game.update(0, 1);
  assert.equal(game.phase, 'resolving');
});

test('physics maintains its 60 Hz step count at 10 FPS and bounds catch-up after a stall', t => {
  const game = fixture(t);
  const steps = game.physicsSteps;
  for (let i = 0; i < 10; i++) game.update(0.1);
  assert.ok(Math.abs(game.physicsSteps - steps - 60) <= 1);
  const beforeStall = game.physicsSteps;
  game.update(1);
  assert.ok(game.physicsSteps - beforeStall <= 16);
  assert.ok(Math.abs(game.timeLeft - (RULES.turnSeconds - 2)) < 1e-8);
});

test('low frame rates cannot stretch the three-second retreat or the ordinary turn clock', t => {
  const game = fixture(t), turn = game.turnSerial;
  game.update(RULES.fixedStep, 4);
  assert.equal(game.timeLeft, RULES.turnSeconds - 4);
  game.selectWeapon('stick');
  game.fire();
  settle(game);
  assert.equal(game.timeLeft, 3);
  const steps = game.physicsSteps;
  game.update(RULES.fixedStep, 1);
  assert.equal(game.timeLeft, 2);
  game.update(RULES.fixedStep, 2);
  assert.equal(game.timeLeft, 0);
  assert.equal(game.phase, 'resolving');
  assert.ok(game.physicsSteps - steps <= 3, 'elapsed time does not cause an unbounded physics catch-up');
  settle(game);
  assert.equal(game.turnSerial, turn + 1);
});

test('an eliminated shooter skips retreat and advances to the next living team', t => {
  const game = fixture(t), shooter = game.active, turn = game.turnSerial;
  game.selectWeapon('stick');
  game.fire();
  assert.equal(game.timeLeft, RULES.retreatSeconds);
  game.eliminate(shooter);
  settle(game);
  assert.equal(game.turnSerial, turn + 1);
  assert.notEqual(game.active.teamId, shooter.teamId);
  assert.equal(game.active.acted, false);
  assert.equal(game.timeLeft, RULES.turnSeconds);
});
