import test from 'node:test';
import assert from 'node:assert/strict';
import { canConsume, consumeEffect, damageResult, formationOf, inventoryFor, nextLivingTeam, spendItem } from '../src/rules.js';
import { RULES } from '../src/config.js';

const clear = () => true;
const unit = (id, x, inventory = {}) => ({ id, teamId: 0, x, y: 2, health: 100, shield: 0, inventory, moved: false, consumed: false, movement: RULES.movement });

test('sharing is direct, respects solid terrain, and never relays through another teammate', () => {
  const a = unit(0, 0), b = unit(1, 3, { chair: 2 }), c = unit(2, 6, { chair: 4 });
  const units = [a, b, c];
  assert.equal(inventoryFor(a, units, clear, 'chair').count, 2);
  assert.equal(inventoryFor(a, units, () => false, 'chair').count, 0);
  assert.deepEqual(spendItem(a, units, clear, 'chair'), { ownerId: 1, borrowed: true });
  assert.equal(b.inventory.chair, 1);
  assert.equal(c.inventory.chair, 4);
  a.x = -2;
  assert.equal(spendItem(a, units, clear, 'chair'), null);
  assert.equal(b.inventory.chair, 1);
});

test('formation bonuses cap at two direct living allies and ignore opponents', () => {
  const a = unit(0, 0), b = unit(1, 1), c = unit(2, 2), d = unit(3, 3);
  assert.equal(formationOf(a, [a, b], clear).attack, 0.1);
  assert.equal(formationOf(a, [a, b, c, d], clear).defense, 0.15);
  b.health = 0;
  c.teamId = 1;
  assert.equal(formationOf(a, [a, b, c], clear).attack, 0);
});

test('consumables apply before movement, do not stack, and healing respects maximum health', () => {
  const a = unit(0, 0);
  assert.equal(canConsume(a, 'choripan'), false);
  assert.equal(consumeEffect(a, 'bag'), true);
  assert.equal(a.movement, RULES.movement * 1.4);
  assert.equal(consumeEffect(a, 'smoke'), false);
  const b = unit(1, 0);
  b.moved = true;
  assert.equal(consumeEffect(b, 'bag'), false);
  const c = unit(2, 0);
  c.health = 90;
  assert.equal(consumeEffect(c, 'choripan'), true);
  assert.equal(c.health, 100);
});

test('armor absorbs modified damage once; protection cannot turn damage into healing', () => {
  assert.deepEqual(damageResult(30, 0.15, 0.15, true, 20), { damage: 15, shield: 0, absorbed: 20 });
  assert.deepEqual(damageResult(10, 0, 0, false, 20), { damage: 0, shield: 10, absorbed: 10 });
});

test('the turn advances past eliminated teams, wrapping without giving extra activations', () => {
  const teams = [{ id: 0 }, { id: 1 }, { id: 2 }];
  const units = [unit(0, 0), { ...unit(1, 0), teamId: 2 }];
  assert.equal(nextLivingTeam(teams, units, 0), 2);
  assert.equal(nextLivingTeam(teams, units, 2), 0);
});
