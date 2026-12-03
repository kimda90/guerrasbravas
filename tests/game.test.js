import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.js';
import { RULES } from '../src/config.js';

await RAPIER.init();

function fixture(t) {
  const noop = () => {};
  const view = {
    scene: new THREE.Scene(), createUnit: () => new THREE.Group(), createPickup: () => new THREE.Group(),
    remove: mesh => mesh.removeFromParent(), setWaterLevel: noop, overview: noop,
    updateUnit: noop, setSelection: noop, setTrajectory: noop, floatText: noop, burst: noop,
  };
  const game = new Game(view, { render: noop, toast: noop }, () => {}, () => 0.999999);
  game.reset(2, true);
  t.after(() => { game.terrain.dispose(); game.events.free(); game.world.free(); });
  return game;
}

function advance(game, frames) {
  for (let i = 0; i < frames; i += 1) game.update(RULES.fixedStep);
}

function passTurn(game) {
  game.skip();
  for (let i = 0; i < 300 && game.phase === 'resolving'; i += 1) game.update(RULES.fixedStep);
  assert.equal(game.phase, 'aiming');
}

test('each team automatically rotates through all four units and wraps to the first', t => {
  const game = fixture(t);
  const starts = [[], []];
  for (let turn = 0; turn < 10; turn += 1) {
    starts[game.teamIndex].push(game.active.index);
    passTurn(game);
  }
  assert.deepEqual(starts, [[0, 1, 2, 3, 0], [0, 1, 2, 3, 0]]);
});

test('rotation follows the manually played unit and skips eliminated units across wraparound', t => {
  const game = fixture(t);
  const roster = game.units.filter(unit => unit.teamId === 0);
  game.selectUnit(roster[2].id);
  assert.equal(game.active, roster[2], 'manual selection before movement remains available');
  passTurn(game);
  passTurn(game);
  assert.equal(game.active, roster[3], 'resume after the unit that actually played');

  game.eliminate(roster[0]);
  passTurn(game);
  passTurn(game);
  assert.equal(game.active, roster[1], 'skip an eliminated unit when wrapping to the start');

  game.eliminate(roster[2]);
  passTurn(game);
  passTurn(game);
  assert.equal(game.active, roster[3]);

  game.eliminate(roster[1]);
  passTurn(game);
  passTurn(game);
  assert.equal(game.active, roster[3], 'a sole survivor continues receiving turns');
});

test('jump while moving preserves horizontal travel and air steering in both directions', t => {
  const game = fixture(t), unit = game.active;
  // A flat, isolated landing strip separates jump steering from slope contact.
  unit.body.setTranslation({ x: 49.5, y: game.terrain.heightAt(49.5) + RULES.unitHalfHeight + 0.04 }, true);
  Object.assign(unit, unit.body.translation()); unit.peak = unit.y;
  const start = { x: unit.x, y: unit.y };
  game.move(1);
  game.jump();
  advance(game, 12);
  assert.ok(unit.x > start.x + 0.5);
  assert.ok(unit.y > start.y + 0.5);
  game.move(-1);
  advance(game, 18);
  assert.ok(unit.body.linvel().x < -1, 'airborne steering reverses direction');
  game.move(0);
  advance(game, 120);
  assert.ok(unit.grounded, `landed at ${unit.x}, ${unit.y}`);
  assert.ok(unit.health > 0);
  assert.equal(unit.jumping, false);
});

test('movement is limited by the clock, not a distance budget', t => {
  const game = fixture(t), unit = game.active;
  unit.body.setTranslation({ x: 48.5, y: 13 + RULES.unitHalfHeight + 0.04 }, true);
  Object.assign(unit, unit.body.translation()); unit.peak = unit.y;
  let travel = 0;
  for (const direction of [1, -1, 1, -1]) {
    const x = unit.x;
    game.move(direction);
    advance(game, 40);
    travel += Math.abs(unit.x - x);
  }
  assert.ok(travel > 5.4, 'travel can exceed the old budget');
  assert.equal(game.active, unit);
  assert.equal(game.phase, 'aiming');
  assert.ok(game.timeLeft > 20);
  assert.ok(unit.body && Math.abs(unit.body.linvel().x) > 1);
  assert.ok(Number.isFinite(unit.x));
  assert.equal('movement' in game.snapshot().active, false);
});

test('the final survivor can still fall into the water before victory is decided', t => {
  const game = fixture(t);
  const survivor = game.active;
  for (const unit of game.units) if (unit !== survivor) game.eliminate(unit);
  survivor.body.setTranslation({ x: 27, y: 20 }, true);
  survivor.body.setLinvel({ x: 0, y: 0 }, true);
  survivor.grounded = false;
  game.skip();
  advance(game, 30);
  assert.equal(game.phase, 'resolving', 'the normal turn delay is not enough for a long fall');
  assert.equal(survivor.health, 100);
  assert.ok(game.physicsSteps >= 30);
  advance(game, 210);
  assert.equal(survivor.health, 0);
  assert.equal(game.phase, 'victory');
  assert.equal(game.winner.name, 'Empate de aguante');
});

test('a unit that never settles cannot block turn advancement indefinitely', t => {
  const game = fixture(t);
  const floating = game.units[2];
  floating.body.setTranslation({ x: 27, y: 50 }, true);
  floating.body.setLinvel({ x: 0, y: 0 }, true);
  floating.body.setGravityScale(0, true);
  game.skip();
  advance(game, 215);
  assert.equal(floating.grounded, false);
  assert.equal(game.phase, 'aiming');
  assert.equal(game.teamIndex, 1);
});

test('announcing another drop does not change the contents of an existing ammo crate', t => {
  const game = fixture(t);
  const unit = game.active;
  const firecrackers = unit.inventory.firecracker;
  const chairs = unit.inventory.chair;
  game.spawnDrop(game.plannedDrop);
  const crate = game.loot[0];
  game.planDrop();
  crate.body.setTranslation({ x: unit.x, y: unit.y }, true);
  game.collectLoot();
  assert.equal(game.loot.length, 0);
  assert.equal(unit.inventory.firecracker, firecrackers + 1);
  assert.equal(unit.inventory.chair, chairs);
});

test('new rounds relocate living units onto safe ground without resetting health or items', t => {
  const game = fixture(t);
  const unit = game.active;
  unit.health = 73;
  unit.inventory.chair = 1;
  const eliminated = game.units.at(-1);
  game.eliminate(eliminated);
  const before = game.units.filter(u => u.health > 0).map(u => [u.x, u.y]);
  passTurn(game);
  assert.equal(game.round, 1);
  // The fixture preserves initial spawn order for unrelated tests. Use a
  // different deterministic shuffle at the next round to exercise relocation.
  game.spawnRandom = () => 0.314159;
  passTurn(game);
  assert.equal(game.round, 2);
  const living = game.units.filter(u => u.health > 0);
  assert.ok(living.some((u, i) => Math.hypot(u.x - before[i][0], u.y - before[i][1]) > 1));
  assert.equal(unit.health, 73);
  assert.equal(unit.inventory.chair, 1);
  assert.equal(eliminated.health, 0);
  for (const u of living) {
    assert.ok(u.y > game.waterY + RULES.unitHalfHeight);
    assert.equal(game.terrain.solidAt(u.x, u.y), false);
    assert.equal(game.terrain.solidAt(u.x, u.y - RULES.unitHalfHeight - 0.16), true);
  }
  assert.ok(living.every((u, i) => living.slice(i + 1).every(v => Math.hypot(u.x - v.x, u.y - v.y) >= 1.79)));
});

test('new matches can use different randomized starting positions', t => {
  const game = fixture(t);
  const before = game.units.map(u => u.x);
  game.spawnRandom = () => 0;
  game.reset(2, true);
  assert.notDeepEqual(game.units.map(u => u.x), before);
});

test('one continuous walk exceeds the old distance budget at five frames per second', t => {
  const game = fixture(t), unit = game.active;
  const neighbor = game.units.find(other => other !== unit && other.x < 10);
  // Keep the path clear on the left plateau; no movement through other bodies.
  if (neighbor) {
    neighbor.body.setTranslation({ x: 36.3, y: game.terrain.heightAt(36.3) + RULES.unitHalfHeight + 0.04 }, true);
    Object.assign(neighbor, neighbor.body.translation()); neighbor.peak = neighbor.y;
  }
  unit.body.setTranslation({ x: 1.5, y: 16 + RULES.unitHalfHeight + 0.04 }, true);
  unit.body.setLinvel({ x: 0, y: 0 }, true);
  Object.assign(unit, unit.body.translation()); unit.peak = unit.y;
  const startX = unit.x, startClock = game.timeLeft, startSteps = game.physicsSteps;
  game.move(1);
  for (let i = 0; i < 7; i++) game.update(0.2, 0.2);
  assert.ok(unit.x - startX > 5.4, `continuous travel: ${unit.x - startX}`);
  assert.equal(game.active, unit);
  assert.equal(game.phase, 'aiming');
  assert.ok(Math.abs(game.timeLeft - (startClock - 1.4)) < 0.001);
  assert.ok(game.physicsSteps - startSteps >= 83);
});
