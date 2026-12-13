import { describe, expect, it, vi } from 'vitest';
import { createLocalStorage } from '../../adapters/browser-storage/local-storage';
import { captureEditContext, initialize, resetDemoData, selectScenario, updateOutstandingPlan, type PlanEditCommand } from '../../application/scenario-state';
import { createBaseline } from '../../domain/demo/baseline';
import type { StoragePort } from '../../ports/storage';

const failingWritePort = (root = createBaseline()): StoragePort => ({ load: () => ({ kind: 'valid', root }), save: () => ({ ok: false, reason: 'write failure' }) });

describe('scenario state', () => {
  it('creates, persists, and reloads a selected scenario', () => {
    const storage = createLocalStorage(localStorage);
    const initial = initialize(storage);
    const selected = selectScenario(initial, storage, 'scenario-packaging-shortage');
    expect(selected.kind).toBe('ready');
    const reloaded = initialize(storage);
    expect(reloaded.kind).toBe('ready');
    if (reloaded.kind === 'ready') expect(reloaded.root.activeScenarioId).toBe('scenario-packaging-shortage');
  });
  it('routes invalid JSON, malformed roots, and read failures to recovery', () => {
    const storage = createLocalStorage(localStorage);
    localStorage.setItem('prosjektmelk.demo.v1', '{oops'); expect(initialize(storage).kind).toBe('recovery');
    const malformed = { ...createBaseline(), activeScenarioId: 'unknown' };
    localStorage.setItem('prosjektmelk.demo.v1', JSON.stringify(malformed)); expect(initialize(storage).kind).toBe('recovery');
    expect(initialize({ load: () => ({ kind: 'unusable', reason: 'read failure' }), save: () => ({ ok: false, reason: 'write failure' }) }).kind).toBe('recovery');
  });
  it('does not expose changed state after failed writes and resets to a fresh baseline after success', () => {
    const storage = createLocalStorage(localStorage);
    const current = initialize(storage);
    const failedSelection = selectScenario(current, failingWritePort(), 'scenario-packaging-shortage');
    expect(failedSelection).toEqual(expect.objectContaining({ kind: 'ready', notice: 'write failure' }));
    if (failedSelection.kind === 'ready') expect(failedSelection.root.activeScenarioId).toBe('scenario-plan-increase');
    expect(resetDemoData(current, failingWritePort())).toEqual(expect.objectContaining({ kind: 'ready', root: current.kind === 'ready' ? current.root : undefined, notice: 'write failure' }));
    const changed = selectScenario(current, storage, 'scenario-delayed-delivery');
    const restored = resetDemoData(changed, storage);
    expect(restored.kind).toBe('ready');
    if (restored.kind === 'ready') expect(restored.root.activeScenarioId).toBe('scenario-plan-increase');
  });
});

const setupEdit = () => {
  const root = createBaseline();
  const scenario = root.scenarios[root.activeScenarioId];
  const plan = scenario.plans[0]!;
  const command: PlanEditCommand = { ...captureEditContext(root, plan.id), commandId: 'first-edit', quantity: ' 002000 ', productionDate: '2026-11-15' };
  const adapter = createLocalStorage(localStorage);
  const storage = { ...adapter, save: vi.fn(adapter.save) };
  return { root, scenario, plan, command, storage };
};

describe('outstanding plan update', () => {
  it('writes one isolated immutable update and replays its receipt after a later edit and reload', () => {
    const { root, scenario, plan, command, storage } = setupEdit();
    const before = structuredClone(root);
    const first = updateOutstandingPlan(root, storage, command);
    if (first.kind !== 'committed') throw new Error(first.kind);
    expect(storage.save).toHaveBeenCalledTimes(1);
    expect(first.receipt).toEqual({ commandId: command.commandId, planId: plan.id, scenarioId: scenario.id, committedRevision: 1 });
    expect(first.root.scenarios[scenario.id]).toEqual({ ...scenario, revision: 1, plans: [{ ...plan, quantity: '2000', productionDate: '2026-11-15' }] });
    expect(first.root.planEdits?.[0]?.fingerprint).toBe(JSON.stringify([command.epoch, scenario.id, scenario.isoWeek, 0, plan.id, '2000', command.productionDate]));
    expect(root).toEqual(before);
    expect(first.root.deliveryRecords).toBe(root.deliveryRecords);
    expect(first.root.scenarios[scenario.id].materials).toBe(scenario.materials);
    expect(first.root.scenarios['scenario-delayed-delivery']).toBe(root.scenarios['scenario-delayed-delivery']);
    const second = updateOutstandingPlan(first.root, storage, { ...command, commandId: 'second', expectedScenarioRevision: 1, quantity: '1' });
    if (second.kind !== 'committed') throw new Error(second.kind);
    const reloaded = initialize(storage);
    if (reloaded.kind !== 'ready') throw new Error(reloaded.kind);
    const current = reloaded.root;
    const replay = updateOutstandingPlan(current, storage, { ...command, quantity: '2000' });
    expect(replay).toEqual({ kind: 'replayed', root: current, receipt: first.receipt });
    expect(current.scenarios[scenario.id].plans[0]?.quantity).toBe('1');
    for (const changed of [{ quantity: '1999' }, { quantity: '1e3' }, { productionDate: 'invalid' }, { planId: 'other' }, { expectedScenarioRevision: 1 }]) {
      expect(updateOutstandingPlan(current, storage, { ...command, ...changed }).kind).toBe('id-conflict');
    }
    expect(updateOutstandingPlan(current, storage, { ...command, commandId: 'fresh' }).kind).toBe('stale-revision');
    expect(storage.save).toHaveBeenCalledTimes(2);
    const switched = selectScenario(reloaded, storage, 'scenario-packaging-shortage');
    if (switched.kind !== 'ready') throw new Error(switched.kind);
    expect(updateOutstandingPlan(switched.root, storage, command).kind).toBe('stale-context');
    expect(initialize(storage)).toMatchObject({ root: { scenarios: { 'scenario-packaging-shortage': root.scenarios['scenario-packaging-shortage'] } } });
    const otherWeek = { ...current, scenarios: { ...current.scenarios, [scenario.id]: { ...current.scenarios[scenario.id], isoWeek: '2026-W47' } } };
    expect(updateOutstandingPlan(otherWeek, storage, command).kind).toBe('stale-context');
    expect(storage.save).toHaveBeenCalledTimes(3);
  });

  it('returns deterministic context, revision, row and status failures before validating the draft', () => {
    const { root, storage, scenario, plan, command } = setupEdit();
    const bad = { ...command, quantity: '', productionDate: 'bad' };
    expect(updateOutstandingPlan(root, storage, { ...bad, commandId: ' ', epoch: 'wrong' }).kind).toBe('invalid-command');
    expect(updateOutstandingPlan(root, storage, { ...bad, epoch: 'wrong' }).kind).toBe('stale-context');
    expect(updateOutstandingPlan(root, storage, { ...bad, expectedScenarioRevision: 1, planId: 'missing' }).kind).toBe('stale-revision');
    expect(updateOutstandingPlan(root, storage, { ...bad, planId: 'missing' }).kind).toBe('invalid-row');
    scenario.plans.push({ ...plan });
    expect(updateOutstandingPlan(root, storage, bad).kind).toBe('invalid-row');
    scenario.plans.pop();
    plan.productionDate = '2026-11-16';
    expect(updateOutstandingPlan(root, storage, bad).kind).toBe('invalid-row');
    plan.status = 'completed';
    expect(updateOutstandingPlan(root, storage, bad).kind).toBe('completed-row');
    expect(storage.save).not.toHaveBeenCalled();
  });

  it.each([
    ['', 'invalid-quantity'], ['000', 'invalid-quantity'], ['-1', 'invalid-quantity'], ['+5', 'invalid-quantity'],
    ['1e3', 'invalid-quantity'], ['１０', 'invalid-quantity'], ['1.0', 'whole-quantity-required'],
    ['.5', 'whole-quantity-required'], ['0001000001', 'quantity-too-large'],
  ])('collects the error for quantity %j before the date error', (quantity, code) => {
    const { root, storage, command } = setupEdit();
    const result = updateOutstandingPlan(root, storage, { ...command, quantity, productionDate: '2026-02-30' });
    expect(result).toMatchObject({ kind: 'invalid-fields', errors: [{ field: 'quantity', code }, { field: 'productionDate', code: 'invalid-date' }] });
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('accepts both quantity limits and both endpoints of a week spanning New Year', () => {
    const { root, storage, command, scenario, plan } = setupEdit();
    scenario.isoWeek = '2026-W01';
    plan.productionDate = '2026-01-01';
    const edit = { ...command, isoWeek: scenario.isoWeek };
    for (const [quantity, productionDate] of [[' 0000001 ', '2025-12-29'], ['001000000', '2026-01-04']]) {
      expect(updateOutstandingPlan(root, storage, { ...edit, quantity, productionDate })).toMatchObject({ kind: 'committed' });
    }
    for (const [productionDate, code] of [['2025-12-28', 'outside-week'], ['2026-01-05', 'outside-week'], ['', 'invalid-date'], ['2026-1-2', 'invalid-date']]) {
      expect(updateOutstandingPlan(root, storage, { ...edit, productionDate })).toMatchObject({ kind: 'invalid-fields', errors: [{ field: 'productionDate', code }] });
    }
    expect(storage.save).toHaveBeenCalledTimes(2);
  });

  it('keeps previous receipts and plan on failed storage and retries the identical submission', () => {
    const { root, command, storage, scenario } = setupEdit();
    const first = updateOutstandingPlan(root, storage, command);
    if (first.kind !== 'committed') throw new Error(first.kind);
    const next = { ...command, expectedScenarioRevision: 1, commandId: 'retry', quantity: '2222' };
    storage.save.mockReturnValueOnce({ ok: false, reason: 'Quota exceeded.' });
    expect(updateOutstandingPlan(first.root, storage, next)).toEqual({ kind: 'save-failed', message: 'Quota exceeded.' });
    expect(initialize(storage)).toEqual({ kind: 'ready', root: first.root });
    const result = updateOutstandingPlan(first.root, storage, next);
    expect(result).toMatchObject({ kind: 'committed', receipt: { commandId: next.commandId, committedRevision: 2 } });
    expect(initialize(storage)).toMatchObject({ root: { scenarios: { [scenario.id]: { revision: 2, plans: [{ quantity: '2222' }] } } } });
  });

  it('invalidates a draft on confirmed reset even when the legacy baseline revision matches', () => {
    const { root, command, storage } = setupEdit();
    const reset = resetDemoData({ kind: 'ready', root }, storage);
    if (reset.kind !== 'ready') throw new Error(reset.kind);
    expect(reset.root.epoch).not.toBe(command.epoch);
    expect(reset.root.planEdits).toEqual([]);
    expect(updateOutstandingPlan(reset.root, storage, command).kind).toBe('stale-context');
    const accepted = updateOutstandingPlan(reset.root, storage, { ...command, epoch: reset.root.epoch! });
    if (accepted.kind !== 'committed') throw new Error(accepted.kind);
    const again = resetDemoData({ kind: 'ready', root: accepted.root }, storage);
    if (again.kind !== 'ready') throw new Error(again.kind);
    expect(again.root.planEdits).toEqual([]);
    expect(again.root.epoch).not.toBe(reset.root.epoch);
    expect(initialize(storage)).toMatchObject({ root: again.root });
  });
});
