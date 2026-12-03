import { expect } from '@playwright/test';

export async function prepareShot(page, angle, power) {
  await expect(page.locator('#inventory-panel')).toBeHidden();
  // The actual pointer gesture controls both components, without hidden sliders.
  const radians = angle * Math.PI / 180;
  const horizontal = Math.sign(Math.cos(radians)) * power * 2;
  const vertical = horizontal * Math.tan(radians);
  await page.mouse.move(700, 460);
  await page.mouse.down();
  await expect(page.locator('#attack-gesture')).toBeVisible();
  await page.mouse.move(700 - horizontal, 460 + vertical);
  await expect.poll(async () => (await page.evaluate(() => window.__GB_TEST__.snapshot())).power).toBe(power);
  expect(Math.abs((await page.evaluate(() => window.__GB_TEST__.snapshot())).angle - angle)).toBeLessThan(1.5);
}
