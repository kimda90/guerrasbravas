import { ITEMS, RULES, PLATFORMS, projectileSpeed, projectilePoint, aimGuide, platformRotation } from './config.js';
import { createFramePlayback } from './frame-playback.js';
import { platformBlocksSegment } from './rules.js';

export class RemoteMatch {
  constructor(game, onEvent, { skipInitialEvents = false } = {}) {
    this.game = game;
    this.view = game.view;
    this.onEvent = onEvent;
    this.playback = createFramePlayback();
    this.models = new Map();
    this.lastEvent = 0;
    this.skipInitialEvents = skipInitialEvents;
    this.draft = null;
  }

  receive(frame) {
    if (!this.playback.receive(frame)) return false;
    if (this.draft && (this.draft.turn !== frame.turn || this.draft.unit !== frame.ui.active?.id
      || frame.ui.phase !== 'aiming' || frame.ui.active?.acted)) this.draft = null;
    this.game.terrain.applySnapshot(frame.terrain.polygons, frame.terrain.revision);
    this.view.setWaterLevel(frame.ui.waterY);
    // A late spectator receives the current world, not a replay of earlier explosions.
    if (this.skipInitialEvents) {
      this.lastEvent = frame.events.at(-1)?.id ?? 0;
      this.skipInitialEvents = false;
    }
    for (const event of frame.events) {
      if (event.id <= this.lastEvent) continue;
      this.lastEvent = event.id;
      if (event.type === 'impact') this.view.burst(event.x, event.y, event.color, event.count);
      if (event.type === 'damage') this.view.floatText(event.x, event.y + 1.7, `−${event.amount}`, '#ff795f');
      if (event.type === 'eliminate') {
        this.view.burst(event.x, event.y, event.color, 18);
        this.view.floatText(event.x, event.y + 1.4, 'AFUERA', '#f6e9cb');
      }
      if (event.type === 'pickup') this.view.floatText(event.x, event.y + 1.6, `+ ${event.label}`, '#ffe096');
      if (event.type === 'victory') this.view.overview();
      this.onEvent(event);
    }
    return true;
  }

  setAim(angle, power) {
    const state = this.playback.latest?.ui;
    if (!state || state.phase !== 'aiming' || state.active?.acted) return;
    this.draft = { angle, power, turn: this.playback.latest.turn, unit: state.active.id };
  }

  snapshot() {
    const frame = this.playback.latest;
    if (!frame) return null;
    const state = frame.ui;
    return { ...state,
      inventory: state.inventory.map(item => ({ ...ITEMS[item.id], ...item, count: item.count === '∞' ? Infinity : item.count,
        ownCount: item.ownCount === '∞' ? Infinity : item.ownCount })),
      consumables: state.consumables.map(item => ({ ...ITEMS[item.id], ...item })),
      ...(this.draft ? { angle: this.draft.angle, power: this.draft.power } : {}),
    };
  }

  update(dt) {
    const frame = this.playback.advance(dt);
    if (!frame) return;
    const state = this.snapshot();
    const active = frame.units.find(unit => unit.id === state.active?.id);
    for (const unit of frame.units) {
      const model = this.game.units.find(value => value.id === unit.id)?.mesh;
      if (!model) continue;
      model.visible = unit.health > 0;
      if (!model.visible) continue;
      const facing = this.draft && unit.id === this.draft.unit ? (Math.cos(this.draft.angle * Math.PI / 180) < 0 ? -1 : 1) : unit.facing;
      this.view.updateUnit(model, { ...unit, facing, y: unit.y - RULES.unitHalfHeight, time: this.playback.stats.clock });
      const weapon = unit.id === state.active?.id ? state.selectedWeapon : unit.selectedWeapon;
      if (weapon) this.view.setHeldItem(model, weapon);
    }
    if (active?.health > 0 && state.phase === 'aiming') {
      const team = state.teams.find(team => team.id === active.teamId);
      this.view.setSelection({ x: active.x, y: active.y - RULES.unitHalfHeight }, RULES.allyRadius, team.accent);
    } else this.view.setSelection(null, 0, '#ffffff');
    const alive = new Set();
    const render = (key, item, create, position) => {
      alive.add(key);
      let model = this.models.get(key);
      if (!model) {
        model = create();
        this.models.set(key, model);
        this.view.scene.add(model);
      }
      position(model, item);
    };
    if (frame.projectile) render(`shot:${frame.projectile.id}`, frame.projectile,
      () => this.view.createProp(frame.projectile.kind, frame.projectile.color),
      (model, item) => { model.position.set(item.x, item.y, 2.2); model.rotation.z = item.rotation; });
    for (const item of frame.loot) render(`loot:${item.id}`, item, () => this.view.createPickup(item.kind),
      (model, item) => model.position.set(item.x, item.y, 2));
    for (const item of frame.barriers) render(`barrier:${item.id}`, item, () => this.view.createPlatform?.(item.kind || 'barrier', item.color, item.teamColor, item.pattern) || this.view.createProp(item.kind || 'barrier'),
      (model, item) => { model.position.set(item.x, item.y, 1.4); model.rotation.z = platformRotation(item.tilt); });
    for (const item of frame.hazards) render(`hazard:${item.id}`, item, () => {
      const model = this.view.createProp('bottle'); model.scale.set(1.7, 0.25, 1); return model;
    }, (model, item) => model.position.set(item.x, item.y - 0.2, 1.2));
    for (const [key, model] of this.models) {
      if (!alive.has(key)) { this.view.remove(model); this.models.delete(key); }
    }
    const guide = state.phase === 'aiming' && active ? aimGuide({ ...active, acted: state.active?.acted }, ITEMS[state.selectedWeapon], state.angle, state.power) : null;
    this.view.setAimGuide?.(guide);
    if (guide?.trajectory && this.draft) this.preview(state, active, frame);
    else this.view.setTrajectory(guide?.trajectory ? frame.trajectory.points : [], frame.trajectory.color);
  }

  preview(state, active, frame) {
    const weapon = ITEMS[state.selectedWeapon];
    if (active.effect !== 'smoke' || !['projectile', 'ray'].includes(weapon.type)) { this.view.setTrajectory([]); return; }
    const angle = state.angle * Math.PI / 180, direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const origin = { x: active.x + direction.x * 0.8, y: active.y + 0.25 + direction.y * 0.45 };
    const points = [origin];
    const speed = projectileSpeed(weapon, state.power);
    if (weapon.type === 'projectile' && state.power === 0) points.push({ x: origin.x + direction.x * 3, y: origin.y + direction.y * 3 });
    else for (let i = 1; i <= (weapon.type === 'ray' ? 56 : 100); i++) {
      const t = i * 0.065;
      const point = weapon.type === 'ray' ? { x: origin.x + direction.x * i * 0.25, y: origin.y + direction.y * i * 0.25 }
        : projectilePoint(origin, direction, speed, state.wind ?? 0, weapon, t);
      const prior = points.at(-1);
      points.push(point);
      if (!this.game.terrain.lineClear(prior, point) || frame.barriers.some(barrier => platformBlocksSegment(barrier, prior, point))
        || frame.units.some(unit => unit.id !== active.id && unit.health > 0 && Math.abs(point.x - unit.x) < 0.34 && Math.abs(point.y - unit.y) < 0.76)
        || point.y < state.waterY || point.x < 0 || point.x > RULES.worldWidth) break;
    }
    this.view.setTrajectory(points, '#bcdfba');
  }

  dispose() {
    for (const model of this.models.values()) this.view.remove(model);
    this.models.clear();
    this.view.setAimGuide?.(null);
    this.view.setTrajectory([]);
    this.playback.reset();
  }
}
