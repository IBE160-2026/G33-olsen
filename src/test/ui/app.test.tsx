import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { APP_STORAGE_KEY } from '../../adapters/browser-storage/local-storage';
import { createBaseline } from '../../domain/demo/baseline';
import { App } from '../../ui/app/App';
import type { StoragePort } from '../../ports/storage';

const failingStorage: StoragePort = { load: () => ({ kind: 'valid', root: createBaseline() }), save: () => ({ ok: false, reason: 'Storage write failed. Retry.' }) };

describe('app shell', () => {
  it('renders the read-only weekly assessment and always-visible calculation trace', () => { render(<App />); expect(screen.getByRole('heading', { name: 'Weekly material assessment' })).toBeInTheDocument(); expect(screen.getByText('Calculation trace for Blueberry puree')).toBeInTheDocument(); expect(screen.getAllByText('Gross Need', { selector: 'th' })).toHaveLength(4); expect(screen.getAllByText('No purchase recommendation').length).toBeGreaterThan(0); expect(screen.getByText(/Weekly material assessment updated for Production-plan increase/)).toBeInTheDocument(); });
  it('opens the documented initial context and changes scenarios', async () => { const user = userEvent.setup(); render(<App />); expect(screen.getByText(/scenario-plan-increase/)).toBeInTheDocument(); expect(screen.getByText('Planning Date:', { selector: 'strong' }).parentElement).toHaveTextContent('2026-11-03'); expect(screen.getByText('Current-state demo')).toBeInTheDocument(); await user.selectOptions(screen.getByLabelText('Demo Scenario'), 'scenario-packaging-shortage'); expect(screen.getByText(/scenario-packaging-shortage/)).toBeInTheDocument(); expect(screen.getByText(/2026-11-04/)).toBeInTheDocument(); expect(screen.getAllByText('150 cup')).toHaveLength(2); expect(screen.getByText('2026-11-08')).toBeInTheDocument(); expect(screen.getByText('Calculation trace for Yogurt cup')).toBeInTheDocument(); expect(screen.getByText(/Weekly material assessment updated for Packaging shortage/)).toBeInTheDocument(); });
  it('traps reset-dialog focus, cancels as a no-op, and restores focus', async () => { const user = userEvent.setup(); render(<App />); const reset = screen.getByRole('button', { name: 'Reset demo data' }); await user.click(reset); const confirm = screen.getByRole('button', { name: 'Confirm reset demo data' }); expect(screen.getByRole('dialog')).toBeInTheDocument(); expect(confirm).toHaveFocus(); await user.tab(); expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus(); await user.tab({ shift: true }); expect(confirm).toHaveFocus(); await user.click(screen.getByRole('button', { name: 'Cancel' })); expect(screen.queryByRole('dialog')).toBeNull(); expect(reset).toHaveFocus(); expect(screen.getByText(/scenario-plan-increase/)).toBeInTheDocument(); });
  it('preserves a non-default scenario on Escape and Cancel, then resets only on confirmation', async () => { const user = userEvent.setup(); localStorage.setItem(APP_STORAGE_KEY, JSON.stringify({ ...createBaseline(), activeScenarioId: 'scenario-delayed-delivery' })); render(<App />); expect(screen.getByText(/scenario-delayed-delivery/)).toBeInTheDocument(); await user.click(screen.getByRole('button', { name: 'Reset demo data' })); fireEvent.keyDown(window, { key: 'Escape' }); expect(screen.queryByRole('dialog')).toBeNull(); expect(screen.getByText(/scenario-delayed-delivery/)).toBeInTheDocument(); await user.click(screen.getByRole('button', { name: 'Reset demo data' })); await user.click(screen.getByRole('button', { name: 'Cancel' })); expect(screen.getByText(/scenario-delayed-delivery/)).toBeInTheDocument(); await user.click(screen.getByRole('button', { name: 'Reset demo data' })); await user.click(screen.getByRole('button', { name: 'Confirm reset demo data' })); expect(screen.getByText(/scenario-plan-increase/)).toBeInTheDocument(); expect(screen.getByRole('status')).toHaveTextContent('Demo data restored.'); });
  it('announces failed writes without exposing an uncommitted scenario', async () => { const user = userEvent.setup(); render(<App storage={failingStorage} />); await user.selectOptions(screen.getByLabelText('Demo Scenario'), 'scenario-packaging-shortage'); expect(screen.getByText(/scenario-plan-increase/)).toBeInTheDocument(); expect(screen.getByRole('status')).toHaveTextContent('Storage write failed. Retry.'); });
  it('shows recovery without using corrupt local state and can reset from recovery', async () => { const user = userEvent.setup(); localStorage.setItem(APP_STORAGE_KEY, '{invalid'); render(<App />); expect(screen.getByRole('alert')).toHaveTextContent('Local demo data cannot be used'); await user.click(screen.getByRole('button', { name: 'Reset demo data' })); await user.click(screen.getByRole('button', { name: 'Confirm reset demo data' })); expect(screen.getByText(/scenario-plan-increase/)).toBeInTheDocument(); });
});

describe('weekly production editor', () => {
  it('keeps focus, links ordered field errors, and updates the visible plan and assessment on successful save', async () => {
    const user = userEvent.setup();
    render(<App />);
    const action = screen.getByRole('button', { name: /Edit plan for Blueberry Yogurt.*2026-11-10/ });
    await user.click(action);
    const dialog = within(screen.getByRole('dialog', { name: 'Edit production plan' }));
    const quantity = dialog.getByLabelText('Planned cups');
    const date = dialog.getByLabelText('Production date');
    expect(quantity).toHaveFocus();
    expect(quantity).toHaveValue('1500');
    expect(date).toHaveValue('2026-11-10');
    await user.tab({ shift: true });
    expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.tab();
    expect(quantity).toHaveFocus();
    fireEvent.change(date, { target: { value: '2026-11-16' } });
    await user.clear(quantity);
    await user.type(quantity, '1.5{Enter}');
    expect(quantity).toHaveFocus();
    expect(quantity).toHaveAccessibleDescription('Cannot calculate: production quantity must be a whole number of cups.');
    expect(date).toHaveAccessibleDescription('Cannot update production date: date must remain within selected week 2026-W46.');
    const links = within(dialog.getByRole('alert')).getAllByRole('link');
    expect(links[0]).toHaveTextContent('Planned cups');
    expect(links[1]).toHaveTextContent('Production date');
    expect(screen.getAllByText('45 kg').length).toBeGreaterThan(0);
    expect(screen.getByText('1500', { selector: 'td' })).toBeInTheDocument();
    await user.click(links[1]!);
    expect(date).toHaveFocus();
    fireEvent.change(date, { target: { value: '2026-11-15' } });
    expect(date).toHaveAttribute('aria-invalid', 'false');
    expect(date).not.toHaveAttribute('aria-describedby');
    expect(dialog.getByRole('alert')).toHaveTextContent('whole number of cups');
    await user.clear(quantity);
    await user.type(quantity, '002000');
    expect(quantity).toHaveAttribute('aria-invalid', 'false');
    expect(dialog.queryByRole('alert')).toBeNull();
    await user.click(dialog.getByRole('button', { name: 'Save' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(action).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Production plan saved');
    const planTable = within(screen.getByRole('table', { name: 'Weekly Production Plan' }));
    expect(planTable.getByRole('cell', { name: '2000' })).toBeInTheDocument();
    expect(planTable.getByRole('cell', { name: '2026-11-15' })).toBeInTheDocument();
    const trace = within(screen.getByRole('table', { name: 'Calculation trace for Blueberry puree' }));
    expect(trace.getByRole('cell', { name: '120 kg' })).toBeInTheDocument();
    expect(trace.getByRole('cell', { name: '300 kg' })).toBeInTheDocument();
    expect(screen.queryByText('45 kg')).toBeNull();
  });

  it('announces each consecutive save in the live region', async () => {
    const user = userEvent.setup();
    render(<App />);
    const status = screen.getByRole('status');
    for (const [quantity, revision] of [['1800', '1'], ['1810', '2']]) {
      await user.click(screen.getByRole('button', { name: /Edit plan for/ }));
      const field = screen.getByLabelText('Planned cups');
      await user.clear(field);
      await user.type(field, quantity + '{Enter}');
      expect(status).toHaveTextContent(`Weekly material assessment updated to revision ${revision}.`);
    }
  });

  it('offers an edit only for Outstanding production within the selected week', () => {
    const root = createBaseline();
    const plans = root.scenarios[root.activeScenarioId].plans;
    plans.push({ ...plans[0]!, id: 'next-week', productionDate: '2026-11-16' });
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(root));
    render(<App />);
    expect(screen.queryByRole('button', { name: /Edit plan.*2026-11-16/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Edit plan.*2026-11-10/ })).toBeInTheDocument();
  });

  it('dismisses changed drafts using Cancel or Escape and restores focus without saving', async () => {
    const user = userEvent.setup();
    const storage = { ...failingStorage, save: vi.fn(failingStorage.save) };
    render(<App storage={storage} />);
    const edit = screen.getByRole('button', { name: /Edit plan for/ });
    for (const cancel of ['Cancel', 'Escape']) {
      await user.click(edit);
      const quantity = screen.getByLabelText('Planned cups');
      await user.clear(quantity);
      await user.type(quantity, '123');
      if (cancel === 'Cancel') await user.click(screen.getByRole('button', { name: 'Cancel' }));
      else await user.keyboard('{Escape}');
      expect(edit).toHaveFocus();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByText('1500', { selector: 'td' })).toBeInTheDocument();
    }
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('preserves the draft, assessment and command ID on storage failure and retries successfully', async () => {
    const user = userEvent.setup();
    const storage = { ...failingStorage, save: vi.fn<StoragePort['save']>().mockReturnValueOnce({ ok: false, reason: 'Storage full.' }).mockReturnValue({ ok: true }) };
    render(<App storage={storage} />);
    await user.click(screen.getByRole('button', { name: /Edit plan for/ }));
    const quantity = screen.getByLabelText('Planned cups');
    await user.clear(quantity);
    await user.type(quantity, '1800{Enter}');
    expect(quantity).toHaveFocus();
    expect(quantity).toHaveValue('1800');
    expect(screen.getByRole('alert')).toHaveTextContent('Storage full.');
    expect(screen.getAllByText('45 kg').length).toBeGreaterThan(0);
    expect(screen.getByText('1500', { selector: 'td' })).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(storage.save).toHaveBeenCalledTimes(2);
    expect(storage.save.mock.calls[0]).toEqual(storage.save.mock.calls[1]);
    expect(screen.getAllByText('90 kg').length).toBeGreaterThan(0);
  });

  it('displays Completed rows read-only and excludes them from the assessment', () => {
    const root = createBaseline();
    root.scenarios[root.activeScenarioId].plans[0]!.status = 'completed';
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(root));
    render(<App />);
    expect(screen.getByRole('cell', { name: 'Completed' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit plan/ })).toBeNull();
    expect(screen.queryByText('45 kg')).toBeNull();
  });
});


describe('material inspection', () => {
  it('opens the mobile sheet, traps focus, and restores focus on Escape', async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = screen.getByRole('button', { name: /Inspect Blueberry puree/ });
    await user.click(button);
    const dialog = within(screen.getByRole('dialog', { name: 'Material detail: Blueberry puree' }));
    expect(dialog.getAllByText('180 kg').length).toBeGreaterThan(0);
    expect(dialog.getByText('0.15 kg')).toBeInTheDocument();
    expect(dialog.getAllByText('45 kg').length).toBeGreaterThan(0);
    const close = dialog.getByRole('button', { name: 'Close detail' });
    expect(close).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(button).toHaveFocus();
  });

  it('updates selected desktop detail after edits and clears it on a scenario switch', async () => {
    const user = userEvent.setup();
    const previousWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    try {
      render(<App />);
      await user.click(screen.getByRole('button', { name: /Inspect Blueberry puree/ }));
      const pane = within(screen.getByRole('complementary', { name: 'Material detail' }));
      expect(pane.getAllByText('45 kg').length).toBeGreaterThan(0);
      const explanation = within(pane.getByRole('region', { name: 'Standard explanation' }));
      expect(explanation.getByText(/weekly recommended quantity from Nordic Berry Ingredients AS is 45 kg/)).toBeInTheDocument();
      expect(explanation.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Order the recommended quantity by the displayed deadline', 'Change the production plan', 'Verify usable inventory']);
      expect(pane.getByRole('region', { name: 'Standard explanation' })).toHaveAttribute('aria-live', 'polite');
      await user.click(screen.getByRole('button', { name: /Edit plan for/ }));
      const field = screen.getByLabelText('Planned cups');
      await user.clear(field);
      await user.type(field, '2000{Enter}');
      expect(pane.getAllByText('120 kg').length).toBeGreaterThan(0);
      expect(explanation.getByText(/weekly recommended quantity from Nordic Berry Ingredients AS is 120 kg/)).toBeInTheDocument();
      expect(explanation.queryByText(/weekly recommended quantity from Nordic Berry Ingredients AS is 45 kg/)).toBeNull();
      await user.selectOptions(screen.getByLabelText('Demo Scenario'), 'scenario-packaging-shortage');
      expect(pane.queryByText('120 kg')).toBeNull();
      expect(pane.getByText('Select a material to inspect its calculation basis.')).toBeInTheDocument();
    } finally { Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth }); }
  });
});


it('groups actions in urgency order and selects the chosen material', async () => {
  const user = userEvent.setup();
  const root = createBaseline();
  const scenario = root.scenarios[root.activeScenarioId];
  const material = scenario.materials[0]!;
  scenario.materials = [
    { ...material, id: 'blocked', name: 'Blocked', bomQuantity: '0' },
    { ...material, id: 'unavailable', name: 'Unavailable', inventory: '0', leadTimeDays: -1 },
    { ...material, id: 'soon', name: 'Soon', inventory: '0', leadTimeDays: 3 },
    { ...material, id: 'today', name: 'Today', inventory: '0', leadTimeDays: 7 },
    { ...material, id: 'overdue', name: 'Late', inventory: '0', leadTimeDays: 8 },
  ];
  const storage: StoragePort = { load: () => ({ kind: 'valid', root }), save: () => ({ ok: true }) };
  render(<App storage={storage} />);
  const actions = within(screen.getByRole('region', { name: 'Action list' }));
  expect(actions.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Overdue', 'Order today', 'Order soon', 'Deadline unavailable', 'Calculation blocked']);
  const soon = actions.getByRole('button', { name: /Order soon — Soon/ });
  await user.click(soon);
  expect(screen.getByRole('dialog', { name: 'Material detail: Soon' })).toBeInTheDocument();
  expect(soon).toHaveAttribute('aria-pressed', 'true');
});

it('does not stack a detail sheet over an editor when resizing from desktop', async () => {
  const user = userEvent.setup();
  const previousWidth = window.innerWidth;
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  try {
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Inspect Blueberry puree/ }));
    await user.click(screen.getByRole('button', { name: /Edit plan for/ }));
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    fireEvent(window, new Event('resize'));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Edit production plan' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: /Edit plan for/ })).toHaveFocus();
  } finally { Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth }); }
});

it('moves focus into the desktop pane when a sheet becomes a pane', async () => {
  const user = userEvent.setup();
  const previousWidth = window.innerWidth;
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
  try {
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Inspect Blueberry puree/ }));
    expect(screen.getByRole('button', { name: 'Close detail' })).toHaveFocus();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    fireEvent(window, new Event('resize'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Close detail' })).toHaveFocus();
  } finally { Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth }); }
});

it('restores focus to the scenario control when an action disappears after an edit', async () => {
  const user = userEvent.setup();
  const previousWidth = window.innerWidth;
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  try {
    render(<App />);
    const actions = within(screen.getByRole('region', { name: 'Action list' }));
    await user.click(actions.getByRole('button', { name: /Blueberry puree/ }));
    await user.click(screen.getByRole('button', { name: /Edit plan for/ }));
    const field = screen.getByLabelText('Planned cups');
    await user.clear(field);
    await user.type(field, '1{Enter}');
    await user.click(screen.getByRole('button', { name: 'Close detail' }));
    expect(screen.getByLabelText('Demo Scenario')).toHaveFocus();
  } finally { Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth }); }
});

it('clears selected material when resetting demo data', async () => {
  const user = userEvent.setup();
  const previousWidth = window.innerWidth;
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  try {
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Inspect Blueberry puree/ }));
    await user.click(screen.getByRole('button', { name: 'Reset demo data' }));
    await user.click(screen.getByRole('button', { name: 'Confirm reset demo data' }));
    expect(screen.queryByRole('heading', { name: 'Material detail: Blueberry puree' })).toBeNull();
    expect(screen.getByText('Select a material to inspect its calculation basis.')).toBeInTheDocument();
  } finally { Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth }); }
});

it('keeps receipt preview and stock unchanged after a storage failure, then posts once on retry', async () => {
  const user = userEvent.setup();
  let persisted = createBaseline();
  let fail = true;
  const storage: StoragePort = {
    load: () => ({ kind: 'valid', root: persisted }),
    save: vi.fn<StoragePort['save']>((root) => { if (fail) return { ok: false, reason: 'Storage full. Retry.' }; persisted = root; return { ok: true }; }),
  };
  const before = JSON.stringify(persisted);
  const view = render(<App storage={storage} />);
  await user.click(screen.getByRole('button', { name: 'Record goods receipt' }));
  await user.type(screen.getByLabelText('Receipt ID'), 'receipt-ui');
  await user.selectOptions(screen.getByLabelText('Material', { exact: true }), screen.getByRole('option', { name: 'Yogurt cup' }).getAttribute('value')!);
  await user.type(screen.getByLabelText('Total received'), '500');
  await user.type(screen.getByLabelText('Rejected quantity'), '20');
  await user.type(screen.getByLabelText('Actual Receipt Date'), '2026-11-03');
  await user.click(screen.getByLabelText('Order Sent Date unknown'));
  await user.click(screen.getByRole('button', { name: 'Preview receipt' }));
  await user.click(screen.getByRole('button', { name: 'Confirm and post receipt' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Storage full. Retry.');
  expect(screen.getByRole('heading', { name: 'Receipt preview — not posted' })).toBeInTheDocument();
  expect(JSON.stringify(persisted)).toBe(before);
  expect(screen.queryByText(/Receipt receipt-ui posted/)).toBeNull();
  fail = false;
  await user.click(screen.getByRole('button', { name: 'Confirm and post receipt' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText(/Receipt receipt-ui posted/)).toBeInTheDocument();
  expect(screen.getByText(/receipt-ui — Yogurt cup: 480 cup accepted/)).toBeInTheDocument();
  expect(persisted.goodsReceipts).toHaveLength(1);
  expect(persisted.deliveryRecords).toHaveLength(4);
  await user.selectOptions(screen.getByLabelText('Demo Scenario'), 'scenario-packaging-shortage');
  expect(screen.getByText('No receipt records for this scenario yet.')).toBeInTheDocument();
  expect(screen.queryByText(/receipt-ui — Yogurt cup/)).toBeNull();
  await user.selectOptions(screen.getByLabelText('Demo Scenario'), 'scenario-plan-increase');
  view.unmount();
  render(<App storage={storage} />);
  await user.click(screen.getByRole('button', { name: 'Record goods receipt' }));
  await user.type(screen.getByLabelText('Receipt ID'), 'receipt-ui');
  await user.selectOptions(screen.getByLabelText('Material', { exact: true }), screen.getByRole('option', { name: 'Yogurt cup' }).getAttribute('value')!);
  await user.type(screen.getByLabelText('Total received'), '500');
  await user.type(screen.getByLabelText('Rejected quantity'), '20');
  await user.type(screen.getByLabelText('Actual Receipt Date'), '2026-11-03');
  await user.click(screen.getByLabelText('Order Sent Date unknown'));
  await user.click(screen.getByRole('button', { name: 'Preview receipt' }));
  await user.click(screen.getByRole('button', { name: 'Confirm and post receipt' }));
  expect(screen.getByRole('alert')).toHaveTextContent('receipt ID is already registered');
  expect(persisted.goodsReceipts).toHaveLength(1);
});

describe('completion preview', () => {
  it('shows allocation impact, acknowledges temporarily, and closes without a storage write', async () => {
    const root = createBaseline();
    const scenario = root.scenarios[root.activeScenarioId];
    const plan = scenario.plans[0]!;
    plan.quantity = '800';
    scenario.plans.push({ ...plan, id: 'later', quantity: '500', productionDate: '2026-11-12' });
    scenario.materials.forEach((material) => { material.inventory = material.unit === 'cup' ? '1000' : '10000'; });
    const storage: StoragePort = { load: () => ({ kind: 'valid', root }), save: vi.fn(() => ({ ok: true as const })) };
    const original = structuredClone(root);
    const user = userEvent.setup(); render(<App storage={storage} />);
    const action = screen.getByRole('button', { name: /Preview completion.*2026-11-12/ });
    await user.click(action);
    const dialog = within(screen.getByRole('dialog', { name: 'Production completion preview' }));
    expect(dialog.getByText(/additional shortage 300 cup/)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: /Acknowledge allocation impact/ }));
    expect(dialog.getByRole('status')).toHaveTextContent('No completion was posted');
    await user.keyboard('{Escape}');
    expect(action).toHaveFocus(); expect(storage.save).not.toHaveBeenCalled(); expect(root).toEqual(original);
  });
  it('announces all physical shortages with exact consumption and balances', async () => {
    const root = createBaseline(); const scenario = root.scenarios[root.activeScenarioId];
    scenario.plans[0]!.quantity = '500';
    scenario.materials.find((m) => m.unit === 'kg')!.inventory = '50';
    scenario.materials.find((m) => m.unit === 'cup')!.inventory = '400';
    const save = vi.fn(() => ({ ok: true as const }));
    const user = userEvent.setup(); render(<App storage={{ load: () => ({ kind: 'valid', root }), save }} />);
    await user.click(screen.getByRole('button', { name: /Preview completion/ }));
    const dialog = within(screen.getByRole('dialog', { name: 'Production completion preview' }));
    expect(dialog.getByRole('alert')).toHaveTextContent('Blueberry puree: physical shortage 25 kg');
    expect(dialog.getByRole('alert')).toHaveTextContent('Yogurt cup: physical shortage 100 cup');
    expect(dialog.getByText(/Consumption 75 kg; physical stock 50 kg; projected stock -25 kg/)).toBeInTheDocument();
    expect(dialog.getByText(/Consumption 500 cup; physical stock 400 cup; projected stock -100 cup/)).toBeInTheDocument();
    expect(dialog.queryByRole('button', { name: /Acknowledge/ })).toBeNull();
    await user.click(dialog.getByRole('button', { name: 'Close preview' })); expect(save).not.toHaveBeenCalled();
  });

});

it('keeps completion preview and stock on save failure, retries with the same command, and focuses history', async () => {
  const user = userEvent.setup();
  const root = createBaseline();
  root.scenarios[root.activeScenarioId].materials.forEach((material) => { material.inventory = '10000'; });
  const storage: StoragePort = { load: () => ({ kind: 'valid', root }), save: vi.fn<StoragePort['save']>().mockReturnValueOnce({ ok: false, reason: 'Storage full.' }).mockReturnValue({ ok: true }) };
  render(<App storage={storage} />);
  await user.click(screen.getByRole('button', { name: /Preview completion for/ }));
  const dialog = within(screen.getByRole('dialog', { name: 'Production completion preview' }));
  const confirm = dialog.getByRole('button', { name: 'Confirm production completion' });
  await user.click(confirm);
  expect(dialog.getByRole('alert')).toHaveTextContent('Storage full.');
  expect(screen.getByRole('row', { name: /Outstanding/ })).toBeInTheDocument();
  expect(root.scenarios[root.activeScenarioId].materials[0]!.inventory).toBe('10000');
  await user.click(confirm);
  expect(screen.queryByRole('dialog')).toBeNull();
  const history = screen.getByText('Consumption history');
  expect(history).toHaveFocus();
  const calls = vi.mocked(storage.save).mock.calls;
  expect(calls[0]![0].completions![0]!.commandId).toBe(calls[1]![0].completions![0]!.commandId);
});

describe('supplier history details', () => {
  it('compares supplier evidence without saving or changing the configured supplier', async () => {
    const root = createBaseline();
    const before = JSON.stringify(root);
    const storage: StoragePort = { load: () => ({ kind: 'valid', root }), save: vi.fn<StoragePort['save']>(() => ({ ok: true })) };
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('button', { name: /Inspect Yogurt lid, production/ }));
    await user.click(screen.getByText('Compare Yogurt lid suppliers'));
    const dairy = within(screen.getByRole('region', { name: 'DairyPack AS comparison' }));
    const pack = within(screen.getByRole('region', { name: 'PackForm AS comparison' }));
    expect(dairy.getByText('Configured scenario supplier')).toBeInTheDocument();
    expect(dairy.getByText('Fixed Lead Time: 3 calendar days')).toBeInTheDocument();
    expect(dairy.getByText('6.0 calendar days')).toBeInTheDocument();
    expect(pack.getByText('Alternative supplier')).toBeInTheDocument();
    expect(pack.getByText('Fixed Lead Time: 4 calendar days (baseline)')).toBeInTheDocument();
    expect(pack.getByText('4.5 calendar days')).toBeInTheDocument();
    expect(pack.getByText('2', { selector: 'dd' })).toBeInTheDocument();
    expect(dairy.getByText('3 calendar days', { selector: 'dd' })).toBeInTheDocument();
    expect(pack.getByText('1 calendar days', { selector: 'dd' })).toBeInTheDocument();
    expect(dairy.getByText('Late deliveries').nextElementSibling).toHaveTextContent('1');
    expect(pack.getByText('Late deliveries').nextElementSibling).toHaveTextContent('1');
    expect(pack.getByText(/actual lead time 4 calendar days; on time or early/)).toBeInTheDocument();
    expect(pack.getByText(/actual lead time 5 calendar days; 1 calendar day late/)).toBeInTheDocument();
    expect(JSON.stringify(root)).toBe(before);
    expect(storage.save).not.toHaveBeenCalled();
  });
  it('retains valid comparison facts while identifying incomplete evidence', async () => {
    const root = createBaseline();
    root.deliveryRecords.push({ id: 'incomplete', supplier: 'PackForm AS', material: 'Yogurt lid', orderSentDate: '', confirmedDeliveryDate: '', actualReceiptDate: '2026-09-21' });
    root.deliveryRecords = root.deliveryRecords.filter((record) => record.supplier !== 'DairyPack AS');
    const storage: StoragePort = { load: () => ({ kind: 'valid', root }), save: vi.fn<StoragePort['save']>(() => ({ ok: true })) };
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('button', { name: /Inspect Yogurt lid, production/ }));
    await user.click(screen.getByText('Compare Yogurt lid suppliers'));
    expect(within(screen.getByRole('region', { name: 'DairyPack AS comparison' })).getByText('No valid delivery history')).toBeInTheDocument();
    const pack = within(screen.getByRole('region', { name: 'PackForm AS comparison' }));
    expect(pack.getByText('4.5 calendar days')).toBeInTheDocument();
    expect(pack.getByText('1 incomplete or invalid delivery record is excluded from statistics.')).toBeInTheDocument();
  });
  it('explains suppressed risk when a qualifying shortage lacks a deadline', async () => {
    const root = createBaseline();
    root.activeScenarioId = 'scenario-delayed-delivery';
    root.scenarios[root.activeScenarioId].materials.find((item) => item.name === 'Yogurt lid')!.leadTimeDays = -1;
    const storage: StoragePort = { load: () => ({ kind: 'valid', root }), save: vi.fn<StoragePort['save']>(() => ({ ok: true })) };
    render(<App storage={storage} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Inspect Yogurt lid, production/ }));
    const message = 'Supplier Risk is unavailable: a valid current deadline is required to compare historical delay.';
    expect(within(screen.getByRole('region', { name: 'Historical supplier risk' })).getByText(message)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Standard explanation' })).getByText(message)).toBeInTheDocument();
    expect(screen.queryByText('A repeat delay could reach or miss the production date.')).not.toBeInTheDocument();
  });
  it('shows retained count, mean and diagnostic when fixed lead time is unavailable', async () => {
    const root = createBaseline();
    const scenario = root.scenarios[root.activeScenarioId];
    const lid = scenario.materials.find((item) => item.name === 'Yogurt lid')!;
    lid.leadTimeDays = -1;
    root.deliveryRecords[0]!.confirmedDeliveryDate = '';
    const storage: StoragePort = { load: () => ({ kind: 'valid', root }), save: vi.fn<StoragePort['save']>(() => ({ ok: true })) };
    render(<App storage={storage} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Inspect Yogurt lid, production/ }));
    const history = within(screen.getByRole('region', { name: 'Supplier delivery history' }));
    expect(history.getByText('1', { selector: 'dd' })).toBeInTheDocument();
    expect(history.getByText('6.0 calendar days')).toBeInTheDocument();
    expect(history.getAllByText('Unavailable')).toHaveLength(2);
    expect(history.getByText('Late-delivery statistics are unavailable: lead time is required for DairyPack AS and Yogurt lid when promised date is absent.')).toBeInTheDocument();
    expect(storage.save).not.toHaveBeenCalled();
  });
});
