import { expect, test } from '@playwright/test';

test('completion preview reflows, supports keyboard and leaves persisted data unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const before = await page.evaluate(() => localStorage.getItem('prosjektmelk.demo.v1'));
  const open = page.getByRole('button', { name: /Preview completion for/ });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Production completion preview' });
  await expect(dialog.getByText(/No stock is deducted/)).toBeVisible();
  await expect(dialog.getByRole('alert').getByText(/physical shortage/).first()).toBeVisible();
  const close = dialog.getByRole('button', { name: 'Close preview' });
  await expect(close).toBeFocused();
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('prosjektmelk.demo.v1'))).toBe(before);
});

test('conflict acknowledgement is temporary across keyboard close, scenario switch and reset cancel', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const raw = localStorage.getItem('prosjektmelk.demo.v1');
    if (!raw) throw new Error('Expected initialized demo');
    const root = JSON.parse(raw);
    const scenario = root.scenarios[root.activeScenarioId];
    scenario.plans[0].quantity = '800';
    scenario.plans.push({ ...scenario.plans[0], id: 'later', quantity: '500', productionDate: '2026-11-12' });
    scenario.materials.forEach((material: { unit: string; inventory: string }) => { material.inventory = material.unit === 'cup' ? '1000' : '10000'; });
    localStorage.setItem('prosjektmelk.demo.v1', JSON.stringify(root));
  });
  await page.reload();
  const read = () => page.evaluate(() => localStorage.getItem('prosjektmelk.demo.v1'));
  const before = await read();
  const open = page.getByRole('button', { name: /Preview completion.*row later/ });
  await open.focus(); await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Production completion preview' });
  const close = dialog.getByRole('button', { name: 'Close preview' });
  const ack = dialog.getByRole('button', { name: /Acknowledge allocation impact/ });
  await expect(dialog.getByText(/additional shortage 300 cup/)).toBeVisible();
  await expect(close).toBeFocused(); await page.keyboard.press('Tab'); await expect(ack).toBeFocused();
  await page.keyboard.press('Enter'); await expect(dialog.getByRole('status')).toContainText('No completion was posted');
  await page.keyboard.press('Escape'); await expect(open).toBeFocused(); expect(await read()).toBe(before);
  await open.click(); await expect(dialog.getByRole('status')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-packaging-shortage');
  const switched = await read();
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  expect(await read()).toBe(switched);
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-plan-increase');
  await open.click(); await expect(dialog.getByRole('status')).toHaveCount(0);
  await page.keyboard.press('Escape');
  const restored = JSON.parse((await read())!); const original = JSON.parse(before!);
  expect(restored.scenarios).toEqual(original.scenarios);
  expect(restored.goodsReceipts).toEqual(original.goodsReceipts);
  expect(restored.deliveryRecords).toEqual(original.deliveryRecords);
});

test('confirms completion and retains read-only consumption history after reload', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const root = JSON.parse(localStorage.getItem('prosjektmelk.demo.v1')!);
    const scenario = root.scenarios[root.activeScenarioId];
    scenario.materials.forEach((material: { inventory: string }) => { material.inventory = '10000'; });
    localStorage.setItem('prosjektmelk.demo.v1', JSON.stringify(root));
  });
  await page.reload();
  await page.getByRole('button', { name: /Preview completion for/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Production completion preview' });
  await dialog.getByRole('button', { name: 'Confirm production completion' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Production completed' })).toBeVisible();
  await page.reload();
  const row = page.getByRole('row').filter({ hasText: 'Completed' });
  await expect(row.getByRole('button', { name: /Edit plan/ })).toHaveCount(0);
  await row.getByText('Consumption history').click();
  await expect(row.getByText(/Blueberry puree:/)).toBeVisible();
});
