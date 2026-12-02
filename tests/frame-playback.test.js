import test from 'node:test';
import assert from 'node:assert/strict';
import { createFramePlayback } from '../src/frame-playback.js';

function frame(time, { turn = 1, projectile = null } = {}) {
  return {
    version: 1, time, turn,
    ui: { phase: 'aiming', turn, inventory: [{ id: 'brick', count: '∞', ownCount: '∞' }], consumables: [],
      teams: [{ id: 0, accent: '#ffcc00' }, { id: 1, accent: '#ee3322' }], active: { id: 0, teamId: 0 } },
    terrain: { revision: 0, polygons: [[[[0, 0], [88, 0], [88, -8], [0, -8], [0, 0]]]] },
    units: [{ id: 0, teamId: 0, x: time * 10, y: 16, vx: 10, vy: 0, health: 100,
      facing: 1, walking: true, active: true, buff: 0, shield: 0, effect: null }],
    projectile,
    loot: [{ id: 1, kind: 'ammo', x: time * 5, y: 20 - time, vx: 5, vy: -1 }],
    barriers: [], hazards: [], trajectory: { points: [], color: '#ffffff' },
    events: [], acks: {}, feedback: {},
  };
}

function shot(id, x, rotation = 0) {
  return { id, x, y: 20, vx: 10, vy: 0, rotation, angvel: 0, kind: 'chair', color: '#ffcc00' };
}

test('delayed bursts interpolate units and loot smoothly without rewinding the presentation clock', () => {
  const playback = createFramePlayback();
  assert.equal(playback.receive(frame(0)), true);
  const samples = [];
  for (let tick = 1; tick <= 90; tick++) {
    if (tick % 6 === 0) {
      assert.equal(playback.receive(frame((tick - 3) / 60)), true);
      assert.equal(playback.receive(frame(tick / 60)), true);
    }
    const drawn = playback.advance(1 / 60);
    samples.push({ x: drawn.units[0].x, loot: drawn.loot[0].x, clock: playback.stats.clock });
  }
  for (let i = 13; i < samples.length; i++) {
    const delta = samples[i].x - samples[i - 1].x;
    assert.ok(delta > 0.1 && delta < 0.22, `unit displacement ${delta}`);
    assert.ok(samples[i].loot > samples[i - 1].loot);
    assert.ok(samples[i].clock >= samples[i - 1].clock);
  }
  for (let tick = 31; tick <= 70; tick++) playback.receive(frame(tick / 20));
  assert.equal(playback.stats.buffered, 12);
  const afterBurst = playback.advance(1 / 60);
  assert.ok(playback.stats.clock >= 3.4);
  assert.ok(afterBurst.units[0].x >= samples.at(-1).x);
});

test('an outage extrapolates for at most100ms, holds, then resynchronizes; a new epoch requires reset', () => {
  const playback = createFramePlayback();
  playback.receive(frame(10));
  const edge = playback.advance(1).units[0].x;
  assert.ok(Math.abs(edge - 101) < 1e-9);
  const clock = playback.stats.clock;
  assert.equal(playback.advance(5).units[0].x, edge);
  assert.equal(playback.stats.clock, clock);
  assert.ok(playback.stats.age >= 6);
  assert.equal(playback.receive(frame(16)), true);
  assert.equal(playback.advance(0).units[0].x, 160);
  assert.equal(playback.stats.resyncs, 2);
  assert.ok(playback.stats.clock > clock);
  assert.equal(playback.receive(frame(0)), false);
  playback.reset();
  assert.equal(playback.latest, null);
  assert.equal(playback.advance(1), null);
  assert.deepEqual(playback.stats, { buffered: 0, clock: 0, age: 0, resyncs: 0 });
  assert.equal(playback.receive(frame(0)), true);
});

test('invalid values, oversized geometry, duplicate IDs and stale authority cannot partially replace a frame', () => {
  const playback = createFramePlayback();
  playback.receive(frame(1));
  const accepted = playback.latest;
  const invalid = [
    value => { value.units[0].x = NaN; },
    value => { value.units[0].vx = Infinity; },
    value => { value.units.push({ ...value.units[0] }); },
    value => { value.units = Array.from({ length: 17 }, (_, id) => ({ ...value.units[0], id })); },
    value => { value.loot = Array.from({ length: 65 }, (_, id) => ({ ...value.loot[0], id })); },
    value => { value.projectile = shot(1, 4, Infinity); },
    value => { value.terrain.polygons[0][0] = Array.from({ length: 20_001 }, () => [0, 0]); },
    value => { value.terrain.polygons[0][0][0][0] = NaN; },
    value => { value.events = [{ id: 1, time: 2, type: 'start' }, { id: 1, time: 2, type: 'start' }]; },
    value => { value.events = [{ id: 1, time: 2, type: 'impact', x: 1, y: 1, count: 1e8 }]; },
    value => { value.acks.host = NaN; },
    value => { value.ui.inventory = [null]; },
    value => { value.ui.teams = [null]; },
    value => { value.events = [{ id: 1, time: 2, type: 'damage', amount: 10 }]; },
    value => { value.turn = value.ui.turn = 0; },
    value => { value.time = 0.9; },
  ];
  for (const mutate of invalid) {
    const value = frame(2);
    mutate(value);
    assert.equal(playback.receive(value), false);
    assert.equal(playback.latest, accepted);
    assert.equal(playback.stats.buffered, 1);
  }
  const source = frame(2);
  assert.equal(playback.receive(source), true);
  source.units[0].x = NaN;
  assert.ok(Number.isFinite(playback.advance(NaN).units[0].x));
});

test('projectiles rotate over the short arc and never interpolate between different or reused instances', () => {
  const playback = createFramePlayback();
  playback.receive(frame(1, { projectile: shot(2, 0, 170 * Math.PI / 180) }));
  playback.receive(frame(1.1, { projectile: shot(2, 1, -170 * Math.PI / 180) }));
  const middle = playback.advance(0.15).projectile;
  assert.ok(middle.x > 0 && middle.x < 1);
  assert.ok(Math.abs(middle.rotation - Math.PI) < 10 * Math.PI / 180, 'rotation crosses180°, not0°');
  playback.receive(frame(1.2, { projectile: shot(3, 80) }));
  assert.equal(playback.advance(0).projectile.x, 80);
  playback.receive(frame(1.3));
  assert.equal(playback.advance(0).projectile, null);
  playback.receive(frame(1.4, { projectile: shot(3, -30) }));
  assert.equal(playback.advance(0).projectile.x, -30, 'a reused ID after disappearance is a new projectile');
});

test('authority metadata updates immediately and presentation cannot regress to a prior turn', () => {
  const playback = createFramePlayback();
  playback.receive(frame(1));
  const next = frame(1.1);
  next.units[0].health = 35;
  next.ui.phase = 'resolving';
  next.acks.guest = 7;
  next.feedback.guest = { id: 1, message: 'Acción rechazada' };
  next.events = [{ id: 1, time: 1.1, type: 'damage', x: 11, y: 16, amount: 65 }];
  playback.receive(next);
  const drawn = playback.advance(0.11);
  assert.equal(drawn.units[0].health, 35);
  assert.equal(drawn.ui.phase, 'resolving');
  assert.equal(drawn.acks.guest, 7);
  assert.equal(drawn.feedback.guest.message, 'Acción rechazada');
  assert.equal(drawn.events[0].id, 1);
  assert.ok(drawn.units[0].x < next.units[0].x, 'only poses use the delayed sample');
  const clock = playback.stats.clock;
  playback.receive(frame(1.2, { turn: 2 }));
  assert.equal(playback.advance(0).turn, 2);
  assert.equal(playback.stats.buffered, 1);
  assert.ok(playback.stats.clock >= clock);
  assert.equal(playback.receive(frame(1.3, { turn: 1 })), false);
  assert.equal(playback.latest.turn, 2);
});
