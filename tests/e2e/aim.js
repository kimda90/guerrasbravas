import { expect } from '@playwright/test';

export async function prepareShot(page, angle, power) {
  await expect(page.locator('#inventory-panel')).toBeHidden();
  // The actual pointer gesture controls both components, without hidden sliders.
  const state = await page.evaluate(() => window.__GB_TEST__.snapshot());
  const pitch = Math.cos(state.angle * Math.PI / 180) < 0 ? 180 - state.angle : state.angle;
  const facing = Math.cos(angle * Math.PI / 180) < 0 ? -1 : 1;
  const targetPitch = facing < 0 ? 180 - angle : angle;
  await page.mouse.move(700, 460);
  await page.mouse.down();
  await expect(page.locator('#attack-gesture')).toBeVisible();
  await page.mouse.move(700 - facing * power * 2, 460 + (targetPitch - pitch) / 0.4);
  await expect.poll(async () => (await page.evaluate(() => window.__GB_TEST__.snapshot())).power).toBe(power);
  expect(Math.abs((await page.evaluate(() => window.__GB_TEST__.snapshot())).angle - angle)).toBeLessThan(0.5);
}
