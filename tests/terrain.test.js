import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import { Terrain } from '../src/terrain.js';

await RAPIER.init();

function fixture() {
  const scene = new THREE.Scene();
  const world = new RAPIER.World({ x: 0, y: -14 });
  const terrain = new Terrain(scene, world);
  return { scene, world, terrain, close() { terrain.dispose(); world.free(); } };
}

test('an explosion creates a real interior hole in both rendering contours and Rapier collision', () => {
  const f = fixture();
  try {
    assert.equal(f.terrain.solidAt(6, 10), true);
    const area = f.terrain.area;
    const removed = f.terrain.destroy(6, 10, 2);
    assert.ok(removed > 12 && removed < 12.6);
    assert.ok(Math.abs(area - f.terrain.area - removed) < 1e-7);
    assert.equal(f.terrain.solidAt(6, 10), false);
    assert.equal(f.terrain.solidAt(8.5, 10), true);
    assert.equal(f.terrain.heightAt(6), 16);
    f.world.step();
    const hit = f.world.castRay(new RAPIER.Ray({ x: 6, y: 10 }, { x: 1, y: 0 }), 4, true);
    assert.ok(hit, 'a ray from the cavity must hit its new wall');
    assert.ok(hit.timeOfImpact > 1.9 && hit.timeOfImpact < 2.1);
    assert.equal(f.terrain.lineClear({ x: 5.2, y: 10 }, { x: 6.8, y: 10 }), true);
    assert.equal(f.terrain.lineClear({ x: 6, y: 10 }, { x: 10, y: 10 }), false);
  } finally { f.close(); }
});

test('a resting rigid body falls when an explosion removes its support', () => {
  const f = fixture();
  try {
    const body = f.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(6, 17));
    f.world.createCollider(RAPIER.ColliderDesc.ball(0.32).setRestitution(0), body);
    for (let i = 0; i < 180; i++) f.world.step();
    const resting = body.translation().y;
    assert.ok(resting > 16.2 && resting < 16.4);
    f.terrain.destroy(6, 15.6, 2.6);
    for (let i = 0; i < 120; i++) f.world.step();
    assert.ok(body.translation().y < resting - 1.5, 'old collider must no longer support the unit');
    assert.ok(body.translation().y > 12, 'remaining terrain must still catch the falling unit');
  } finally { f.close(); }
});

test('spawn feet have solid support and clear body space; gaps and empty blasts remain empty', () => {
  const f = fixture();
  try {
    assert.equal(f.terrain.spawnPoints.length, 16);
    for (const { x, y } of f.terrain.spawnPoints) {
      assert.equal(f.terrain.solidAt(x, y - 0.1), true, `support at ${x}, ${y}`);
      assert.equal(f.terrain.solidAt(x, y + 0.8), false, `body clearance at ${x}, ${y}`);
      assert.equal(f.terrain.solidAt(x, y + 1.6), false, `head clearance at ${x}, ${y}`);
    }
    assert.equal(f.terrain.heightAt(27), null);
    const area = f.terrain.area;
    const handles = f.terrain.colliders.map(collider => collider.handle);
    assert.equal(f.terrain.destroy(27, 23, 1), 0);
    assert.equal(f.terrain.area, area);
    assert.deepEqual(f.terrain.colliders.map(collider => collider.handle), handles);
    f.world.step();
    assert.equal(f.world.castRay(new RAPIER.Ray({ x: 27, y: 12 }, { x: 0, y: -1 }), 25, true), null);
  } finally { f.close(); }
});
