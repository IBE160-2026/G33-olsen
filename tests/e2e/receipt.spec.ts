import { test, expect, type Page } from '@playwright/test';

const origin = 'http://127.0.0.1:4179';
async function guard(page: Page) {
  const blocked: string[] = [];
  await page.route('**/*', async (route) => {
    if (new URL(route.request().url()).origin === origin) await route.continue();
    else { blocked.push(route.request().url()); await route.abort(); }
  });
  await page.routeWebSocket('**/*', (socket) => {
    const url = new URL(socket.url());
    if (url.protocol === 'ws:' && url.host === new URL(origin).host && url.pathname === '/' && url.searchParams.size === 1 && url.searchParams.has('token')) socket.connectToServer();
    else { blocked.push(socket.url()); socket.close(); }
  });
  return blocked;
}
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('prosjektmelk.demo.v1'));

async function fillReceipt(page: Page) {
  await page.getByLabel('Receipt ID').fill('receipt-1');
  await page.getByLabel('Material', { exact: true }).selectOption({ label: 'Yogurt cup' });
  await page.getByLabel('Total received').fill('500');
  await page.getByLabel('Rejected quantity').fill('20');
  const planningDate = await page.locator('.context p').filter({ hasText: 'Planning Date:' }).textContent();
  await page.getByLabel('Actual Receipt Date').fill(planningDate!.match(/\d{4}-\d{2}-\d{2}/)![0]);
  await page.getByLabel('Order Sent Date unknown').check();
  await page.getByRole('button', { name: 'Preview receipt' }).click();
}

test('receipt preview is temporary, keyboard accessible and reflows', async ({ page }) => {
  const blocked = await guard(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const before = await stored(page);
  const open = page.getByRole('button', { name: 'Record goods receipt' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Preview goods receipt' });
  const first = dialog.getByLabel('Receipt ID');
  const last = dialog.getByRole('button', { name: 'Confirm and post receipt' });
  await expect(first).toBeFocused();
  await fillReceipt(page);
  await expect(dialog.getByText(/accepted: 480 cup/)).toBeVisible();
  await expect(dialog.getByText(/Existing physical stock: 1600 cup; projected physical stock: 2080 cup/)).toBeVisible();
  await expect(dialog.getByText('Incomplete delivery record')).toBeVisible();
  const heading = dialog.getByRole('heading', { name: 'Receipt preview — not posted' });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await first.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.getByLabel('Rejected quantity').fill('-1');
  await page.getByLabel('Total received').fill('');
  await expect(heading).toHaveCount(0);
  await page.getByRole('button', { name: 'Preview receipt' }).click();
  await expect(page.getByLabel('Total received')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Rejected quantity')).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('Total received').fill('500');
  await expect(page.getByLabel('Total received')).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByLabel('Rejected quantity')).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByText('Correct the following before previewing:')).toBeVisible();
  for (const control of await dialog.locator('input:not([disabled]), select, button').all()) {
    await control.scrollIntoViewIfNeeded();
    await expect(control).toBeVisible();
    await expect(control).toBeInViewport();
  }
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  expect(await stored(page)).toBe(before);
  expect(blocked).toEqual([]);
});

test('scenario switch and reset cannot retain a receipt preview or mutate stock and history', async ({ page }) => {
  const blocked = await guard(page);
  await page.goto('/');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-packaging-shortage');
  const baseline = JSON.parse((await stored(page))!);
  const open = page.getByRole('button', { name: 'Record goods receipt' });
  await open.click();
  await fillReceipt(page);
  await expect(page.getByText(/Existing physical stock: 650 cup; projected physical stock: 1130 cup/)).toBeVisible();
  expect(JSON.parse((await stored(page))!)).toEqual(baseline);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-plan-increase');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-packaging-shortage');
  expect(JSON.parse((await stored(page))!)).toEqual(baseline);
  await open.click();
  await expect(page.getByText('Receipt preview — not posted')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  expect(JSON.parse((await stored(page))!)).toEqual(baseline);
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm reset demo data' }).click();
  const reset = JSON.parse((await stored(page))!);
  expect(reset.activeScenarioId).toBe('scenario-plan-increase');
  expect(reset.scenarios).toEqual(baseline.scenarios);
  expect(reset.deliveryRecords).toEqual(baseline.deliveryRecords);
  await open.click();
  await expect(page.getByText('Receipt preview — not posted')).toHaveCount(0);
  await page.keyboard.press('Escape');
  expect(JSON.parse((await stored(page))!)).toEqual(reset);
  expect(blocked).toEqual([]);
});


test('posting updates stock and survives reload', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-packaging-shortage');
  await page.getByRole('button', { name: 'Record goods receipt' }).click();
  await fillReceipt(page);
  await page.getByRole('button', { name: 'Confirm and post receipt' }).click();
  await expect(page.getByText(/Receipt receipt-1 posted/)).toBeVisible();
  const root = JSON.parse((await stored(page))!);
  expect(root.scenarios['scenario-packaging-shortage'].materials.find((m: { name: string }) => m.name === 'Yogurt cup').inventory).toBe('1130');
  expect(root.goodsReceipts).toHaveLength(1);
  expect(root.deliveryRecords).toHaveLength(4);
  await page.reload();
  expect(JSON.parse((await stored(page))!).goodsReceipts).toHaveLength(1);
  await expect(page.getByRole('heading', { name: 'Weekly material assessment' })).toBeVisible();
});

test('unknown order date stays excluded from supplier history after posting', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-delayed-delivery');
  await page.getByRole('button', { name: 'Record goods receipt' }).click();
  await page.getByLabel('Receipt ID').fill('receipt-unknown-order');
  await page.getByLabel('Material', { exact: true }).selectOption({ label: 'Yogurt lid' });
  await page.getByLabel('Total received').fill('10');
  await page.getByLabel('Rejected quantity').fill('0');
  await page.getByLabel('Actual Receipt Date').fill('2026-11-03');
  await page.getByLabel('Order Sent Date unknown').check();
  await page.getByRole('button', { name: 'Preview receipt' }).click();
  await page.getByRole('button', { name: 'Confirm and post receipt' }).click();
  await expect(page.getByText(/Receipt receipt-unknown-order posted/)).toBeVisible();
  const saved = (await stored(page))!;
  const root = JSON.parse(saved);
  const delivery = root.deliveryRecords.find((item: { receiptId?: string }) => item.receiptId === 'receipt-unknown-order');
  expect(delivery).toBeDefined();
  await page.getByRole('button', { name: /Inspect Yogurt lid, production/ }).click();
  const history = page.getByRole('region', { name: 'Supplier delivery history' });
  await expect(history.locator('li').filter({ hasText: delivery.id })).toContainText('Incomplete delivery record');
  await expect(history.locator('li').filter({ hasText: delivery.id })).toContainText('Order Sent Date: Unknown');
  await expect(history.locator('div').filter({ has: page.getByText('Valid deliveries', { exact: true }) })).toHaveText('Valid deliveries1');
  await expect(history).toContainText('6.0 calendar days');
  await expect(history.locator('div').filter({ has: page.getByText('Late deliveries', { exact: true }) })).toHaveText('Late deliveries1');
  await expect(history).toContainText('3 calendar days');
  await page.getByRole('button', { name: 'Close detail' }).click();
  expect(await stored(page)).toBe(saved);
});

test('complete receipt updates shared history while stock stays scenario-specific and reset restores baseline', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-delayed-delivery');
  await page.getByRole('button', { name: 'Record goods receipt' }).click();
  await page.getByLabel('Receipt ID').fill('receipt-complete-history');
  await page.getByLabel('Material', { exact: true }).selectOption({ label: 'Yogurt lid' });
  await page.getByLabel('Total received').fill('10');
  await page.getByLabel('Rejected quantity').fill('0');
  await page.getByLabel('Actual Receipt Date').fill('2026-11-03');
  await page.getByLabel('Order Sent Date', { exact: true }).fill('2026-10-30');
  await page.getByLabel('Confirmed Delivery Date (optional)').fill('2026-11-02');
  await page.getByRole('button', { name: 'Preview receipt' }).click();
  await page.getByRole('button', { name: 'Confirm and post receipt' }).click();
  let root = JSON.parse((await stored(page))!);
  expect(root.scenarios['scenario-delayed-delivery'].materials.find((m: { name: string }) => m.name === 'Yogurt lid').inventory).toBe('510');
  expect(root.scenarios['scenario-plan-increase'].materials.find((m: { name: string }) => m.name === 'Yogurt lid').inventory).toBe('1700');
  await page.getByRole('button', { name: /Inspect Yogurt lid, production/ }).click();
  let history = page.getByRole('region', { name: 'Supplier delivery history' });
  await expect(history.locator('div').filter({ has: page.getByText('Valid deliveries', { exact: true }) })).toHaveText('Valid deliveries2');
  await expect(history).toContainText('5.0 calendar days');
  await expect(history.locator('div').filter({ has: page.getByText('Late deliveries', { exact: true }) })).toHaveText('Late deliveries2');
  await page.getByRole('button', { name: 'Close detail' }).click();
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-plan-increase');
  await page.getByRole('button', { name: /Inspect Yogurt lid, production/ }).click();
  history = page.getByRole('region', { name: 'Supplier delivery history' });
  await expect(history).toContainText('5.0 calendar days');
  await expect(history.locator('div').filter({ has: page.getByText('Valid deliveries', { exact: true }) })).toHaveText('Valid deliveries2');
  await page.getByRole('button', { name: 'Close detail' }).click();
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm reset demo data' }).click();
  root = JSON.parse((await stored(page))!);
  expect(root.deliveryRecords).toHaveLength(3);
  expect(root.scenarios['scenario-delayed-delivery'].materials.find((m: { name: string }) => m.name === 'Yogurt lid').inventory).toBe('500');
  await page.getByRole('button', { name: /Inspect Yogurt lid, production/ }).click();
  await expect(page.getByRole('region', { name: 'Supplier delivery history' })).toContainText('6.0 calendar days');
});

test('persisted supplier whitespace matches and long delivery IDs wrap in desktop detail', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-delayed-delivery');
  await page.evaluate(() => {
    const key = 'prosjektmelk.demo.v1';
    const root = JSON.parse(localStorage.getItem(key)!);
    root.scenarios['scenario-delayed-delivery'].materials.find((m: { name: string }) => m.name === 'Yogurt lid').supplier = ' DairyPack AS ';
    root.deliveryRecords[0].supplier = ' DairyPack AS ';
    root.deliveryRecords[0].id = 'delivery-' + 'longidentifier'.repeat(30);
    localStorage.setItem(key, JSON.stringify(root));
  });
  await page.reload();
  await page.getByRole('button', { name: /Inspect Yogurt lid, production/ }).click();
  const history = page.getByRole('region', { name: 'Supplier delivery history' });
  await expect(history).toContainText('6.0 calendar days');
  expect(await history.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  expect(await page.locator('.detail-pane').evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});
