import { test, expect } from '@playwright/test';
import { prepareShot } from './aim.js';

async function snapshot(page) {
  return page.evaluate(() => window.__GB_TEST__.snapshot());
}

async function startMatch(page, teams = 2, ordered = false) {
  await page.goto(ordered ? '/?test=1&spawns=ordered' : '/?test=1');
  await expect(page.getByRole('button', { name: 'Jugar', exact: true })).toBeEnabled();
  await page.locator('.team-option').filter({ has: page.locator(`input[value="${teams}"]`) }).click();
  await page.getByRole('button', { name: 'Jugar', exact: true }).click();
  await expect.poll(async () => (await snapshot(page)).phase).toBe('aiming');
}


function captureErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('the production build starts a rendered match with a running Rapier world', async ({ page }) => {
  const errors = captureErrors(page);
  await startMatch(page, 3);
  await expect(page.locator('.viewport canvas')).toBeVisible();
  await expect(page.locator('.scoreboard [data-team]:visible')).toHaveCount(3);
  await expect.poll(async () => (await snapshot(page)).physicsSteps).toBeGreaterThan(10);
  const state = await snapshot(page);
  expect(state.units).toHaveLength(12);
  expect(state.units.every(unit => Number.isFinite(unit.x) && Number.isFinite(unit.y))).toBe(true);
  expect(state.terrainArea).toBeGreaterThan(500);
  const image = await page.locator('.viewport canvas').screenshot();
  expect(image.byteLength).toBeGreaterThan(20_000);
  expect(errors).toEqual([]);
});

test('a launched firecracker removes terrain and starts the three-second retreat', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = captureErrors(page);
  await startMatch(page, 2, true);
  const before = await snapshot(page);
  await page.locator('#inventory-toggle').click();
  await page.locator('[data-weapon="firecracker"]').click();
  // Fire across the plateau, not into the firing unit's own support.
  const craterAngle = 30;
  await prepareShot(page, craterAngle, 10);
  await page.mouse.up();
  await expect.poll(async () => {
    const state = await snapshot(page);
    return [state.turn, state.active.id, state.active.acted, state.timeLeft <= 3,
      state.inventory.find(item => item.id === 'firecracker').ownCount];
  }).toEqual([before.turn, before.active.id, true, true,
    before.inventory.find(item => item.id === 'firecracker').ownCount - 1]);
  await expect.poll(async () => (await snapshot(page)).terrainArea, { timeout: 15_000 })
    .toBeLessThan(before.terrainArea - 0.5);
  await expect.poll(async () => (await snapshot(page)).phase, { timeout: 15_000 }).toBe('aiming');
  const afterAttack = await snapshot(page);
  expect(afterAttack.active.id).toBe(before.active.id);
  expect(afterAttack.active.acted).toBe(true);
  expect(afterAttack.timeLeft).toBeLessThanOrEqual(3);
  await expect(page.locator('#inventory-toggle')).toBeDisabled();
  await expect.poll(async () => (await snapshot(page)).timeLeft, { timeout: 8_000 }).toBeLessThan(afterAttack.timeLeft);
  // Physics may need additional simulation time on software-rendered CI.
  await expect.poll(async () => {
    const state = await snapshot(page);
    return [state.turn, state.phase];
  }, { timeout: 35_000 }).toEqual([before.turn + 1, 'aiming']);
  expect((await snapshot(page)).active.teamId).not.toBe(before.active.teamId);
  expect(errors).toEqual([]);
});

test('consumables change movement and are locked after consuming or moving', async ({ page }) => {
  const errors = captureErrors(page);
  await startMatch(page);
  const before = await snapshot(page);
  await page.locator('#inventory-toggle').click();
  await expect(page.locator('[data-consume="bag"]')).toBeEnabled();
  await page.locator('[data-consume="bag"]').click();
  await expect.poll(async () => (await snapshot(page)).active.effect).toBe('bag');
  const boosted = await snapshot(page);
  expect(boosted.active.speed).toBeGreaterThan(before.active.speed * 1.39);
  await expect(page.locator('[data-consume="smoke"]')).toBeDisabled();
  await page.locator('#skip-button').click();
  await expect.poll(async () => {
    const state = await snapshot(page);
    return state.phase === 'aiming' && state.active?.teamId !== before.active.teamId;
  }).toBe(true);
  await page.locator('#inventory-toggle').click();
  await expect(page.locator('[data-consume="bag"]')).toBeEnabled();
  const next = await snapshot(page);
  await page.keyboard.down('d');
  await expect.poll(async () => (await snapshot(page)).active.moved).toBe(true);
  await page.keyboard.up('d');
  const moved = await snapshot(page);
  expect(moved.active.speed).toBe(next.active.speed);
  expect(moved.active.moved).toBe(true);
  await expect(page.locator('[data-consume="bag"]')).toBeDisabled();
  expect(errors).toEqual([]);
});

for (const { shotDirection, direction } of [
  { shotDirection: 'right', direction: 1 },
  { shotDirection: 'left', direction: -1 },
]) {
  test(`slingshot fires opposite the pull in both axes, toward the ${shotDirection}`, async ({ page }) => {
    const errors = captureErrors(page);
    await startMatch(page, 2, true);
    const before = await snapshot(page);
    await page.mouse.move(700, 460);
    await page.mouse.down();
    await expect(page.locator('#attack-gesture')).toBeVisible();
    const pressed = await snapshot(page);
    expect(pressed.angle).toBe(before.angle);
    expect(pressed.power).toBe(0);

    // A pure upward drag must point DOWN, even from the default upward angle.
    await page.mouse.move(700, 400);
    const vertical = await snapshot(page);
    expect(Math.sin(vertical.angle * Math.PI / 180)).toBeLessThan(-0.99);
    expect(vertical.power).toBeCloseTo(30, 0);
    await expect.poll(async () => {
      const value = await snapshot(page);
      return value.aimTarget.y - value.active.y;
    }).toBeLessThan(-4);
    expect(vertical.projectile).toBe(false);

    await page.mouse.move(700 + direction * 120, 400);
    const opposite = await snapshot(page);
    expect(Math.cos(opposite.angle * Math.PI / 180) * direction).toBeLessThan(0);
    expect(Math.sin(opposite.angle * Math.PI / 180)).toBeLessThan(0);
    expect(opposite.power).toBeCloseTo(Math.hypot(120, 60) / 2, 1);
    await page.mouse.move(700, 460);
    expect((await snapshot(page)).power).toBe(0);

    await page.mouse.move(700 - direction * 120, 400);
    const charged = await snapshot(page);
    expect(Math.cos(charged.angle * Math.PI / 180) * direction).toBeGreaterThan(0);
    expect(Math.sin(charged.angle * Math.PI / 180)).toBeLessThan(0);
    expect(charged.power).toBeCloseTo(Math.hypot(120, 60) / 2, 1);
    expect(charged.projectile).toBe(false);
    await expect.poll(async () => (await snapshot(page)).aimCone.visible).toBe(true);
    expect((await snapshot(page)).trajectoryPoints).toBe(0);

    await page.mouse.move(700 - direction * 240, 400);
    expect((await snapshot(page)).power).toBe(100);
    await expect.poll(async () => (await snapshot(page)).aimCone.length).toBeGreaterThan(charged.aimCone.length);
    // Pull down before release to shoot up.
    await page.mouse.move(700 - direction * 60, 580);
    const upwards = await snapshot(page);
    expect(Math.sin(upwards.angle * Math.PI / 180)).toBeGreaterThan(0);
    await expect.poll(async () => {
      const value = await snapshot(page);
      return value.aimTarget.y - value.active.y;
    }).toBeGreaterThan(3);
    await page.mouse.up();
    await expect(page.locator('#attack-gesture')).toBeHidden();
    const fired = await snapshot(page);
    expect(fired.phase).toBe('resolving');
    expect(fired.projectile).toBe(true);
    expect(fired.projectileVelocity.x * direction).toBeGreaterThan(0);
    expect(fired.inventory.find(item => item.id === 'chair').ownCount)
      .toBe(before.inventory.find(item => item.id === 'chair').ownCount - 1);
    expect(errors).toEqual([]);
  });
}

test('clicking, tiny drags, and unloading to the anchor release without spending a turn', async ({ page }) => {
  const errors = captureErrors(page);
  await startMatch(page);
  const before = await snapshot(page);
  for (const direction of [1, -1]) {
    for (const action of ['click', 'deadzone', 'unload']) {
      await page.mouse.move(700, 460);
      await page.mouse.down();
      expect((await snapshot(page)).power).toBe(0);
      if (action === 'deadzone') await page.mouse.move(700 + direction * 3, 460);
      if (action === 'unload') {
        await page.mouse.move(700 - direction * 100, 460, { steps: 4 });
        expect((await snapshot(page)).power).toBeGreaterThan(0);
        await page.mouse.move(700, 460, { steps: 4 });
      }
      expect((await snapshot(page)).power).toBe(0);
      await page.mouse.up();
      await expect(page.locator('#attack-gesture')).toBeHidden();
      expect((await snapshot(page)).power).toBe(0);
      // A zero-charge mouse release must not spend an action.
      const released = await snapshot(page);
      expect(released.phase).toBe('aiming');
      expect(released.active.id).toBe(before.active.id);
      expect(released.projectile).toBe(false);
      expect(released.inventory.find(item => item.id === 'chair').ownCount)
        .toBe(before.inventory.find(item => item.id === 'chair').ownCount);
    }
  }
  expect(errors).toEqual([]);
});

test('Escape and lost window focus cancel a pending mouse attack', async ({ page }) => {
  const errors = captureErrors(page);
  await startMatch(page);
  const before = await snapshot(page);
  for (const cancel of ['escape', 'blur']) {
    await page.mouse.move(700, 460);
    await page.mouse.down();
    await page.mouse.move(640, 420, { steps: 3 });
    await expect(page.locator('#attack-gesture')).toBeVisible();
    expect((await snapshot(page)).power).toBeGreaterThan(0);
    if (cancel === 'escape') {
      await page.locator('#inventory-toggle').focus();
      await page.keyboard.press('Escape');
    }
    else await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect(page.locator('#attack-gesture')).toBeHidden();
    await page.mouse.up();
    const state = await snapshot(page);
    expect(state.phase).toBe('aiming');
    expect(state.projectile).toBe(false);
    expect(state.inventory.find(item => item.id === 'chair').ownCount)
      .toBe(before.inventory.find(item => item.id === 'chair').ownCount);
  }
  expect(errors).toEqual([]);
});

test('middle drag pans the map and the wheel zooms without changing the attack', async ({ page }) => {
  const errors = captureErrors(page);
  await startMatch(page);
  await expect.poll(async () => (await snapshot(page)).camera.targetZoom).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Ver todo el mapa', exact: true }).click();
  await expect.poll(async () => Math.abs((await snapshot(page)).camera.zoom - 1)).toBeLessThan(0.01);
  const before = await snapshot(page);
  await page.mouse.move(720, 480);
  await page.mouse.wheel(0, -120);
  await expect.poll(async () => (await snapshot(page)).camera.zoom).toBeGreaterThan(before.camera.zoom);
  const zoomed = await snapshot(page);
  await page.mouse.down({ button: 'middle' });
  await page.mouse.move(820, 510, { steps: 6 });
  await page.mouse.up({ button: 'middle' });
  const panned = await snapshot(page);
  expect(panned.camera.x).toBeLessThan(zoomed.camera.x - 1);
  expect(panned.camera.y).toBeGreaterThan(zoomed.camera.y + 0.1);
  expect(panned.angle).toBe(before.angle);
  expect(panned.power).toBe(before.power);
  expect(panned.phase).toBe('aiming');
  expect(panned.projectile).toBe(false);
  await expect(page.locator('#attack-gesture')).toBeHidden();
  await page.mouse.wheel(0, 120);
  await expect.poll(async () => (await snapshot(page)).camera.zoom).toBeLessThan(zoomed.camera.zoom);
  await page.getByRole('button', { name: 'Ver todo el mapa', exact: true }).click();
  await expect.poll(async () => Math.abs((await snapshot(page)).camera.x - 44)).toBeLessThan(0.1);
  await expect.poll(async () => Math.abs((await snapshot(page)).camera.zoom - 1)).toBeLessThan(0.01);
  expect(errors).toEqual([]);
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  test('mobile menu and match controls fit the viewport and remain usable', async ({ page }) => {
    // Allow the software-rendered browser additional time without changing other test budgets.
    test.setTimeout(120_000);
    const errors = captureErrors(page);
    await page.goto('/?test=1');
    const play = page.getByRole('button', { name: 'Jugar', exact: true });
    await expect(play).toBeEnabled();
    const menuBounds = await play.boundingBox();
    expect(menuBounds.x).toBeGreaterThanOrEqual(0);
    expect(menuBounds.x + menuBounds.width).toBeLessThanOrEqual(391);
    expect(menuBounds.y + menuBounds.height).toBeLessThanOrEqual(845);
    await page.locator('.team-option').filter({ has: page.locator('input[value="2"]') }).tap();
    await play.tap();
    await expect.poll(async () => (await snapshot(page)).phase).toBe('aiming');
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(fits).toBe(true);
    for (const selector of ['#inventory-toggle', '#skip-button', '[data-move="-1"]', '[data-move="1"]', '.jump-button']) {
      const button = page.locator(selector);
      await expect(button).toBeVisible();
      const bounds = await button.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.y).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(391);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(845);
    }
    // The media controls must not cover the pause button's touch target.
    const pause = page.locator('#pause-button');
    const media = await page.locator('.session-tools').boundingBox();
    const pauseBounds = await pause.boundingBox();
    expect(media.x + media.width).toBeLessThanOrEqual(pauseBounds.x);
    await pause.tap({ timeout: 10_000 });
    await expect(page.locator('.pause-layer')).toBeVisible();
    await page.locator('#resume-button').tap();
    await expect(page.locator('.pause-layer')).toBeHidden();
    await expect.poll(async () => (await snapshot(page)).phase).toBe('aiming');
    expect(errors).toEqual([]);
  });
});

test('the broadcast scoreboard and 5 by 6 inventory toggle leave camera controls available', async ({ page }) => {
  await startMatch(page, 3);
  await expect(page.locator('.broadcast-header #match-elapsed')).toBeVisible();
  await expect(page.locator('.broadcast-header #wind-value')).toBeVisible();
  await expect(page.locator('#inventory-panel')).toBeHidden();
  await expect(page.locator('.inventory-slots > *')).toHaveCount(30);
  await expect(page.locator('#angle, #power, #fire-button, .turn-notice')).toHaveCount(0);
  await expect(page.locator('.broadcast-header #skip-button')).toBeVisible();
  await expect(page.locator('.broadcast-header .roster-button').first()).toHaveText('Tano');
  await page.mouse.click(720, 480, { button: 'right' });
  await expect(page.locator('#inventory-panel')).toBeVisible();
  await page.mouse.click(720, 480, { button: 'right' });
  await expect(page.locator('#inventory-panel')).toBeHidden();
  await page.getByRole('button', { name: 'Ver todo el mapa', exact: true }).click();
  await expect.poll(async () => (await snapshot(page)).camera.targetZoom).toBe(1);
  await page.getByRole('button', { name: 'Centrar unidad activa', exact: true }).click();
  await expect.poll(async () => (await snapshot(page)).camera.targetZoom).toBeGreaterThan(1);
});

test('smoke swaps the cone for the ballistic trajectory and the inventory follows the unit', async ({ page }) => {
  await startMatch(page);
  await expect.poll(async () => (await snapshot(page)).aimCone.visible).toBe(true);
  expect((await snapshot(page)).trajectoryPoints).toBe(0);
  // Select the second living unit: it owns the smoke item.
  await page.locator('.roster-button').nth(1).click();
  await page.locator('#inventory-toggle').click();
  await expect(page.locator('[data-consume="smoke"]')).toBeEnabled();
  await page.locator('[data-consume="smoke"]').click();
  await expect.poll(async () => (await snapshot(page)).active.effect).toBe('smoke');
  await expect.poll(async () => (await snapshot(page)).trajectoryPoints).toBeGreaterThan(1);
  expect((await snapshot(page)).aimCone.visible).toBe(false);
  const panel = page.locator('#inventory-panel');
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1440);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(960);
});

test('arrow keys raise/lower the target and Space charges until release, Enter jumps', async ({ page }) => {
  await startMatch(page);
  await expect.poll(async () => (await snapshot(page)).aimTarget.visible).toBe(true);
  const before = await snapshot(page);
  const elevation = state => Math.sin(state.angle * Math.PI / 180);
  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => elevation(await snapshot(page))).toBeGreaterThan(elevation(before) + 0.15);
  await page.keyboard.up('ArrowUp');
  const raised = await snapshot(page);
  await page.keyboard.down('ArrowDown');
  await expect.poll(async () => elevation(await snapshot(page))).toBeLessThan(elevation(raised) - 0.2);
  await page.keyboard.up('ArrowDown');
  const lowered = await snapshot(page);
  await expect.poll(async () => (await snapshot(page)).aimTarget.y).toBeLessThan(raised.aimTarget.y);
  // Releasing the arrow stops aiming; no synthetic repeated key events.
  await page.waitForTimeout(200);
  expect((await snapshot(page)).angle).toBeCloseTo(lowered.angle, 5);
  await page.keyboard.down('Space');
  await expect.poll(async () => (await snapshot(page)).power).toBeGreaterThan(15);
  expect((await snapshot(page)).projectile).toBe(false);
  await expect.poll(async () => (await snapshot(page)).power).toBeGreaterThan(70);
  await page.keyboard.up('Space');
  await expect.poll(async () => (await snapshot(page)).active.acted).toBe(true);
  expect((await snapshot(page)).timeLeft).toBeLessThanOrEqual(3);
});

test('canceling a keyboard charge prevents a shot when Space is released', async ({ page }) => {
  await startMatch(page);
  await page.keyboard.down('Space');
  await expect.poll(async () => (await snapshot(page)).power).toBeGreaterThan(10);
  await page.keyboard.press('Escape');
  await page.keyboard.up('Space');
  expect((await snapshot(page)).active.acted).toBe(false);
  expect((await snapshot(page)).projectile).toBe(false);
});

test('holding movement during an attack resumes walking automatically during retreat', async ({ page }) => {
  test.setTimeout(90_000);
  await startMatch(page, 2, true);
  const initial = await snapshot(page);
  await page.locator('#inventory-toggle').click();
  await page.locator('[data-weapon="stick"]').click();
  await page.keyboard.down('Space');
  await expect.poll(async () => (await snapshot(page)).power).toBeGreaterThan(10);
  await page.keyboard.up('Space');
  await expect.poll(async () => (await snapshot(page)).active.acted).toBe(true);
  await page.keyboard.down('d');
  // This is one keydown, not repeated key presses after the shot resolves.
  await expect.poll(async () => {
    const state = await snapshot(page);
    return state.active.id === initial.active.id && state.phase === 'aiming' && state.active.x > initial.active.x + 0.3;
  }, { timeout: 15_000 }).toBe(true);
  await page.keyboard.up('d');
  const retreat = await snapshot(page);
  expect(retreat.timeLeft).toBeLessThanOrEqual(3);
});
