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
