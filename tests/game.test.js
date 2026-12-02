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
  const game = new Game(view, { render: noop, toast: noop });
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

test('airborne movement uses the remaining budget after releasing the key and stops when exhausted', t => {
  const game = fixture(t);
  const unit = game.active;
  unit.movement = 1.05;
  const startX = unit.x, startY = unit.y;
  game.jump();
  const horizontalBudget = unit.movement;
  game.move(1);
  advance(game, 1);
  game.move(0);
  const releasedBudget = unit.movement;
  advance(game, 20);
  assert.ok(unit.movement < releasedBudget - 0.2, 'airborne drift must spend movement');
  assert.equal(unit.movement, 0);
  assert.ok(unit.x - startX <= horizontalBudget + 0.01, 'drift cannot exceed the available travel');
  assert.ok(unit.y > startY + 0.5, 'the budget must stop horizontal travel while still airborne');
  const stoppedX = unit.x;
  advance(game, 8);
  assert.ok(Math.abs(unit.x - stoppedX) < 0.005);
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
