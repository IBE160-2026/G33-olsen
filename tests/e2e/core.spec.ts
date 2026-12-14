import { test as base, expect, chromium, type BrowserContext, type Page, type Locator } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { createBaseline } from '../../src/domain/demo/baseline';

const origin = 'http://127.0.0.1:4179';
async function secureContext(context: BrowserContext, blocked: string[]) {
  await context.route('**/*', async (route) => {
    if (new URL(route.request().url()).origin === origin) await route.continue();
    else { blocked.push(route.request().url()); await route.abort(); }
  });
  await context.routeWebSocket('**/*', (socket) => {
    const url = new URL(socket.url());
    if (url.protocol === 'ws:' && url.host === new URL(origin).host && url.pathname === '/'
      && url.searchParams.size === 1 && Boolean(url.searchParams.get('token'))) socket.connectToServer();
    else { blocked.push(socket.url()); socket.close(); }
  });
  await context.addInitScript(() => {
    Object.defineProperty(crypto, 'randomUUID', { value: () => {
      const next = Number(sessionStorage.getItem('e2e-uuid-sequence') ?? '0') + 1;
      sessionStorage.setItem('e2e-uuid-sequence', String(next));
      return `00000000-0000-4000-8000-${String(next).padStart(12, '0')}`;
    } });
  });
}
const test = base.extend<{ guard: void }>({
  guard: [async ({ context }, use) => {
    const blocked: string[] = [];
    await secureContext(context, blocked);
    await use();
    expect(blocked, 'Unexpected external HTTP or WebSocket attempts').toEqual([]);
  }, { auto: true }],
});

test('actual Chromium 200% browser zoom', async ({}, testInfo) => {
  const extension = fileURLToPath(new URL('./zoom-extension', import.meta.url));
  const context = await chromium.launchPersistentContext(testInfo.outputPath('zoom-profile'), {
    channel: 'chromium', headless: true, viewport: { width: 1280, height: 720 }, serviceWorkers: 'block',
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  const blocked: string[] = [];
  try {
    await secureContext(context, blocked);
    const page = await context.newPage();
    await page.goto(origin);
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const before = await page.evaluate(() => ({ width: innerWidth, dpr: devicePixelRatio, scale: visualViewport!.scale }));
    const zoom = await worker.evaluate(async () => {
      // Chrome extension APIs are available in this service worker.
      const chromeApi = (globalThis as any).chrome;
      const [tab] = await chromeApi.tabs.query({ active: true, currentWindow: true });
      const initial = await chromeApi.tabs.getZoom(tab.id);
      await chromeApi.tabs.setZoom(tab.id, 2);
      return { initial, actual: await chromeApi.tabs.getZoom(tab.id) };
    });
    expect(zoom).toEqual({ initial: 1, actual: 2 });
    await expect.poll(() => page.evaluate(() => innerWidth)).toBe(640);
    expect(before).toEqual({ width: 1280, dpr: 1, scale: 1 });
    expect(await page.evaluate(() => ({ width: innerWidth, dpr: devicePixelRatio, scale: visualViewport!.scale }))).toEqual({ width: 640, dpr: 2, scale: 1 });
    const opener = page.getByRole('button', { name: /Edit plan for/ });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Edit production plan' });
    await checkLayout(page, dialog);
    await dialog.getByLabel('Planned cups').fill('1000');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(opener).toBeFocused();
    const pane = await detail(page, 'Blueberry puree');
    await checkLayout(page, page.getByRole('dialog'));
    await fact(pane, 'Net Need', '0 kg');
    await closeDetail(pane);
    const lidPane = await detail(page, 'Yogurt lid');
    await lidPane.getByText('Compare Yogurt lid suppliers').focus();
    await page.keyboard.press('Enter');
    await expect(lidPane.getByRole('region', { name: 'DairyPack AS comparison' })).toContainText('Configured scenario supplier');
    await expect(lidPane.getByRole('region', { name: 'PackForm AS comparison' })).toContainText('4.5 calendar days');
    await checkLayout(page, page.getByRole('dialog'));
    await checkTextOverlap(lidPane.locator('.supplier-comparison'));
    await closeDetail(lidPane);
    await checkTextOverlap(page.locator('.shell'));
    const receiptOpener = page.getByRole('button', { name: 'Record goods receipt' });
    await receiptOpener.click();
    const receipt = page.getByRole('dialog', { name: 'Preview goods receipt' });
    await receipt.getByLabel('Receipt ID').fill('zoom-receipt');
    await receipt.getByLabel('Material', { exact: true }).selectOption({ label: 'Yogurt cup' });
    await receipt.getByLabel('Total received').fill('500');
    await receipt.getByLabel('Rejected quantity').fill('20');
    const date = await page.locator('.context p').filter({ hasText: 'Planning Date:' }).textContent();
    await receipt.getByLabel('Actual Receipt Date').fill(date!.match(/\d{4}-\d{2}-\d{2}/)![0]);
    await receipt.getByLabel('Order Sent Date unknown').check();
    await receipt.getByRole('button', { name: 'Preview receipt' }).click();
    await expect(receipt.getByText(/accepted: 480 cup/)).toBeVisible();
    await expect(receipt.getByText('Incomplete delivery record')).toBeVisible();
    await checkLayout(page, receipt);
    await page.keyboard.press('Escape');
    await expect(receiptOpener).toBeFocused();
    const completionOpener = page.getByRole('button', { name: /Preview completion for/ });
    await completionOpener.click();
    const completion = page.getByRole('dialog', { name: 'Production completion preview' });
    await expect(completion.getByText(/No stock is deducted/)).toBeVisible();
    await checkLayout(page, completion);
    await page.keyboard.press('Escape');
    await expect(completionOpener).toBeFocused();
  } finally {
    await context.close();
    expect(blocked, 'Unexpected external HTTP or WebSocket attempts').toEqual([]);
  }
});

async function edit(page: Page, quantity: string, date?: string) {
  await page.getByRole('button', { name: /Edit plan for/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit production plan' });
  await dialog.getByLabel('Planned cups').fill(quantity);
  if (date) await dialog.getByLabel('Production date').fill(date);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('status')).toContainText('Production plan saved. Weekly material assessment updated');
}
async function detail(page: Page, material: string): Promise<Locator> {
  await page.getByRole('button', { name: `Inspect ${material}, production`, exact: false }).click();
  await expect(page.getByRole('status')).toContainText(`Material detail updated for ${material}.`);
  const pane = page.locator('.material-detail');
  await expect(pane.getByRole('heading', { name: `Material detail: ${material}` })).toBeVisible();
  return pane;
}
async function fact(pane: Locator, label: string, value: string) {
  await expect(pane.getByText(label, { exact: true }).locator('..').locator('dd')).toHaveText(value);
}
async function closeDetail(pane: Locator) { await pane.getByRole('button', { name: 'Close detail' }).click(); }

const scenarios = [
  { id: 'scenario-plan-increase', date: '2026-11-10', initial: '1000', initialGross: '150 kg', final: '1500', material: 'Blueberry puree', gross: '225 kg', available: '180 kg', net: '45 kg', supplier: 'Nordic Berry Ingredients AS', lead: '3 calendar days', deadline: '2026-11-07', unaffected: 'Yogurt cup' },
  { id: 'scenario-packaging-shortage', date: '2026-11-12', initial: '600', initialGross: '600 cup', final: '800', material: 'Yogurt cup', gross: '800 cup', available: '650 cup', net: '150 cup', supplier: 'PackForm AS', lead: '4 calendar days', deadline: '2026-11-08', unaffected: 'Yogurt lid' },
  { id: 'scenario-delayed-delivery', date: '2026-11-10', initial: '500', initialGross: '500 lid', final: '600', material: 'Yogurt lid', gross: '600 lid', available: '500 lid', net: '100 lid', supplier: 'DairyPack AS', lead: '3 calendar days', deadline: '2026-11-07', unaffected: 'Yogurt cup' },
];

async function planRow(page: Page, quantity: string, date: string) {
  const row = page.getByRole('table', { name: 'Weekly Production Plan' }).getByRole('row').filter({ hasText: 'Blueberry Yogurt, 150 g cup' });
  await expect(row.getByRole('cell')).toHaveText(['Blueberry Yogurt, 150 g cup', date, quantity, 'Outstanding', 'Edit planPreview completion']);
}
async function snapshot(page: Page, s: typeof scenarios[number], initial: boolean) {
  await planRow(page, initial ? s.initial : s.final, s.date);
  const pane = await detail(page, s.material);
  await fact(pane, 'Production date', s.date);
  await fact(pane, 'Planned quantity', `${initial ? s.initial : s.final} cups`);
  await fact(pane, 'Gross Need', initial ? s.initialGross : s.gross);
  await fact(pane, 'Net Need', initial ? `0 ${s.net.split(' ')[1]}` : s.net);
  await fact(pane, 'Recommended Order Quantity', initial ? 'No purchase recommendation' : s.net);
  await fact(pane, 'Latest Safe Order Date', initial ? 'Not applicable' : s.deadline);
  await closeDetail(pane);
}
async function journey(page: Page, s: typeof scenarios[number]) {
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption(s.id);
  await edit(page, s.initial);
  await snapshot(page, s, true);
  await edit(page, s.final);
  await planRow(page, s.final, s.date);
  const pane = await detail(page, s.material);
  for (const [label, value] of [['Gross Need', s.gross], ['Available Quantity before allocation', s.available], ['Net Need', s.net], ['Supplier', s.supplier], ['Fixed Lead Time', s.lead], ['Recommended Order Quantity', s.net], ['Latest Safe Order Date', s.deadline]]) await fact(pane, label, value);
  const explanation = pane.getByRole('region', { name: 'Standard explanation' });
  for (const value of [s.gross, s.available, s.net, s.supplier, s.deadline, 'does not confirm supplier availability']) await expect(explanation).toContainText(value);
  await expect(explanation.locator('li')).toHaveText(s.id === 'scenario-delayed-delivery' ? ['Contact the named supplier', 'Seek expedited or alternative supply', 'Change the production plan', 'Accept the displayed supplier risk'] : ['Order the recommended quantity by the displayed deadline', 'Change the production plan', 'Verify usable inventory']);
  await closeDetail(pane);
  const unaffected = await detail(page, s.unaffected);
  await fact(unaffected, 'Net Need', `0 ${s.unaffected === 'Yogurt cup' ? 'cup' : 'lid'}`);
  await fact(unaffected, 'Recommended Order Quantity', 'No purchase recommendation');
  await closeDetail(unaffected);
}
for (const s of scenarios) test(`documented calculation: ${s.id}`, async ({ page }) => {
  await page.goto('/');
  await journey(page, s);
});

test('week boundaries accept Monday and Sunday and reject outside dates', async ({ page }) => {
  await page.goto('/');
  for (const [date, deadline] of [['2026-11-09', '2026-11-06'], ['2026-11-15', '2026-11-12']]) {
    await edit(page, '1500', date);
    await planRow(page, '1500', date);
    const pane = await detail(page, 'Blueberry puree');
    await fact(pane, 'Production date', date);
    await fact(pane, 'Latest Safe Order Date', deadline);
    await closeDetail(pane);
  }
  for (const date of ['2026-11-08', '2026-11-16']) {
    await page.getByRole('button', { name: /Edit plan for/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit production plan' });
    await dialog.getByLabel('Production date').fill(date);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Cannot update production date: date must remain within selected week 2026-W46.');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await planRow(page, '1500', '2026-11-15');
    const pane = await detail(page, 'Blueberry puree');
    await fact(pane, 'Production date', '2026-11-15');
    await fact(pane, 'Net Need', '45 kg');
    await fact(pane, 'Latest Safe Order Date', '2026-11-12');
    await closeDetail(pane);
  }
});

test('isolation, reload, reset cancellation and confirmed reset', async ({ page }) => {
  await page.goto('/');
  await edit(page, '1000');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-packaging-shortage');
  await edit(page, '600');
  await page.reload();
  await snapshot(page, scenarios[1], true);
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await snapshot(page, scenarios[1], true);
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-plan-increase');
  await snapshot(page, scenarios[0], true);
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-packaging-shortage');
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm reset demo data' }).click();
  await expect(page.getByRole('status')).toHaveText('Demo data restored.');
  await expect(page.getByLabel('Demo Scenario', { exact: true })).toHaveValue('scenario-plan-increase');
  for (const s of scenarios) {
    await page.getByLabel('Demo Scenario', { exact: true }).selectOption(s.id);
    await snapshot(page, s, false);
  }
  for (const s of scenarios) await journey(page, s);
});

async function checkLayout(page: Page, container: Locator) {
  const items = container.locator('h2, h3, h4, p, dt, dd, label, input, select, button, li');
  for (const item of await items.all()) {
    await item.scrollIntoViewIfNeeded();
    await expect(item).toBeVisible();
    const dimensions = await item.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const parent = element.closest('.dialog, .detail-pane')!.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return { left: rect.left - parent.left, right: parent.right - rect.right,
        clipped: element.scrollWidth > element.clientWidth + 1,
        covered: element.matches('button, input, select') && !(hit === element || element.contains(hit)) };
    });
    expect(dimensions.left).toBeGreaterThanOrEqual(-1);
    expect(dimensions.right).toBeGreaterThanOrEqual(-1);
    expect(dimensions.clipped).toBe(false);
    expect(dimensions.covered).toBe(false);
  }
  await checkTextOverlap(container);
  const overflow = await page.evaluate(() => Array.from(document.querySelectorAll('main, .shell, .material-assessment, .production-plan, .assessment-trace, .dialog, .detail-pane'))
    .filter((element) => element.scrollWidth > element.clientWidth + 1)
    .map((element) => `${element.tagName}.${element.className}: ${element.scrollWidth}/${element.clientWidth}`));
  expect(overflow, 'Primary-flow containers must not overflow horizontally').toEqual([]);
}

async function checkTextOverlap(container: Locator) {
  const overlaps = await container.evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const rects: { text: string; rect: DOMRect; parent: Element }[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent?.trim() || !node.parentElement || node.parentElement.closest('.sr-only, [aria-hidden="true"]')) continue;
      const style = getComputedStyle(node.parentElement);
      if (style.visibility === 'hidden' || style.display === 'none' || node.parentElement.closest('thead') && getComputedStyle(node.parentElement.closest('thead')!).position === 'absolute') continue;
      const range = document.createRange(); range.selectNodeContents(node);
      for (const rect of range.getClientRects()) if (rect.width && rect.height) rects.push({ text: node.textContent.trim(), rect, parent: node.parentElement });
    }
    const collisions: string[] = [];
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      if (a.parent === b.parent || a.parent.contains(b.parent) || b.parent.contains(a.parent)) continue;
      if (Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left) > 1
        && Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top) > 1) collisions.push(`${a.text} / ${b.text}`);
    }
    return collisions;
  });
  expect(overlaps, 'Text must not overlap').toEqual([]);
}

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 30; i++) {
    if (await target.evaluate((element) => document.activeElement === element)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

for (const size of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) test(`keyboard and responsive flow ${size.width}x${size.height}`, async ({ page }) => {
  await page.setViewportSize(size);
  await page.goto('/');
  const opener = page.getByRole('button', { name: /Edit plan for/ });
  await tabTo(page, opener); await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Edit production plan' });
  await expect(dialog.getByLabel('Planned cups')).toBeFocused();
  await checkLayout(page, dialog);
  await dialog.getByLabel('Planned cups').fill('1000');
  await page.keyboard.press('Enter');
  await expect(opener).toBeFocused();
  const inspect = page.getByRole('button', { name: /Inspect Blueberry puree, production/ });
  await tabTo(page, inspect); await page.keyboard.press('Enter');
  const pane = page.locator('.material-detail');
  await expect(pane.getByRole('heading', { name: 'Material detail: Blueberry puree' })).toBeVisible();
  await expect(pane.getByRole('button', { name: 'Close detail' })).toBeVisible();
  await checkLayout(page, size.width < 1280 ? page.getByRole('dialog') : page.locator('.detail-pane'));
  if (size.width < 1280) await page.keyboard.press('Escape');
  else await pane.getByRole('button', { name: 'Close detail' }).click();
  await expect(inspect).toBeFocused();
  await checkTextOverlap(page.locator('.shell'));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('supplier history is descriptive and inspectable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByLabel('Demo Scenario').selectOption('scenario-delayed-delivery');
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  const pane = await detail(page, 'Yogurt lid');
  const history = pane.getByRole('region', { name: 'Supplier delivery history' });
  await expect(history).toContainText('6.0 calendar days');
  await expect(pane.getByRole('region', { name: 'Historical supplier risk' })).toContainText('A repeat delay could reach or miss the production date.');
  await expect(pane.getByRole('region', { name: 'Standard explanation' })).toContainText('Contact the named supplier');
  await expect(history).toContainText('delivery-dairypack-lid-1');
  await expect(history).toContainText('Valid delivery record');
  await expect(pane.getByRole('button', { name: 'Close detail' })).toBeFocused();
  const compare = pane.getByText('Compare Yogurt lid suppliers');
  await compare.focus();
  await page.keyboard.press('Enter');
  await expect(pane.getByRole('region', { name: 'DairyPack AS comparison' })).toContainText('Configured scenario supplier');
  await expect(pane.getByRole('region', { name: 'PackForm AS comparison' })).toContainText('4.5 calendar days');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await expect(pane).toContainText('100 lid');
  await expect(pane).toContainText('2026-11-07');
  await closeDetail(pane);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
});

test('comparison retains partial evidence and never changes planning across scenario edits', async ({ page }) => {
  const root = createBaseline();
  root.activeScenarioId = 'scenario-delayed-delivery';
  root.deliveryRecords = root.deliveryRecords.filter((record) => record.supplier !== 'DairyPack AS');
  await page.goto('/');
  await page.evaluate((fixture) => localStorage.setItem('prosjektmelk.demo.v1', JSON.stringify(fixture)), root);
  await page.reload();
  const before = await page.evaluate(() => localStorage.getItem('prosjektmelk.demo.v1'));
  const pane = await detail(page, 'Yogurt lid');
  await expect(pane).toContainText('100 lid');
  await expect(pane).toContainText('2026-11-07');
  await pane.getByText('Compare Yogurt lid suppliers').click();
  await expect(pane.getByRole('region', { name: 'DairyPack AS comparison' })).toContainText('No valid delivery history');
  await expect(pane.getByRole('region', { name: 'PackForm AS comparison' })).toContainText('4.5 calendar days');
  await closeDetail(pane);
  expect(await page.evaluate(() => localStorage.getItem('prosjektmelk.demo.v1'))).toBe(before);
  await page.getByRole('button', { name: 'Record goods receipt' }).click();
  const receipt = page.getByRole('dialog', { name: 'Preview goods receipt' });
  await receipt.getByLabel('Receipt ID').fill('comparison-incomplete');
  await receipt.getByLabel('Material', { exact: true }).selectOption({ label: 'Yogurt lid' });
  await receipt.getByLabel('Total received').fill('10');
  await receipt.getByLabel('Rejected quantity').fill('0');
  await receipt.getByLabel('Actual Receipt Date').fill('2026-11-03');
  await receipt.getByLabel('Order Sent Date unknown').check();
  await receipt.getByRole('button', { name: 'Preview receipt' }).click();
  await receipt.getByRole('button', { name: 'Confirm and post receipt' }).click();
  await edit(page, '500');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-plan-increase');
  await page.getByLabel('Demo Scenario', { exact: true }).selectOption('scenario-delayed-delivery');
  const after = await detail(page, 'Yogurt lid');
  await expect(after).toContainText('No purchase recommendation');
  await after.getByText('Compare Yogurt lid suppliers').click();
  await expect(after.getByRole('region', { name: 'DairyPack AS comparison' })).toContainText('1 incomplete or invalid delivery record is excluded');
  await closeDetail(after);
});
