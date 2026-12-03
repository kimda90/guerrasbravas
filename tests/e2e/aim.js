import { expect } from '@playwright/test';

export async function prepareShot(page, angle, power) {
  await expect(page.locator('#inventory-panel')).toBeHidden();
  const radians = angle * Math.PI / 180;
  const distance = power * 2;
  await page.mouse.move(700, 460);
  await page.mouse.down();
  await expect(page.locator('#attack-gesture')).toBeVisible();
  await page.mouse.move(700 - Math.cos(radians) * distance, 460 + Math.sin(radians) * distance);
  // Pointer coordinates can be rounded to whole pixels by the browser.
  const read = () => page.evaluate(() => window.__GB_TEST__.snapshot());
  await expect.poll(async () => Math.abs((await read()).power - power)).toBeLessThan(1);
  await expect.poll(async () => Math.abs((await read()).angle - angle)).toBeLessThan(3);
  const actual = await read();
  return { angle: actual.angle, power: actual.power };
}
