import { describe, expect, it } from 'vitest';
import { APP_STORAGE_KEY, createLocalStorage } from '../../adapters/browser-storage/local-storage';
import { captureEditContext, updateOutstandingPlan } from '../../application/scenario-state';
import { createBaseline } from '../../domain/demo/baseline';

describe('browser storage adapter', () => {
  it('uses only its namespaced key and validates the whole root', () => {
    localStorage.setItem('another-app', 'preserve');
    const adapter = createLocalStorage(localStorage);
    expect(adapter.save(createBaseline())).toEqual({ ok: true });
    expect(adapter.load().kind).toBe('valid');
    expect(localStorage.getItem('another-app')).toBe('preserve');
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify({ ...createBaseline(), extra: true }));
    expect(adapter.load().kind).toBe('unusable');
  });
  it('converts browser access exceptions into unavailable storage outcomes', () => {
    const unavailable = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } } as unknown as Storage;
    const adapter = createLocalStorage(unavailable);
    expect(adapter.load()).toMatchObject({ kind: 'unusable' });
    expect(adapter.save(createBaseline())).toMatchObject({ ok: false });
  });
  it('rejects invalid nested field types, calendar dates, ISO weeks, and lead times', () => {
    const adapter = createLocalStorage(localStorage);
    const invalid = (mutate: (root: ReturnType<typeof createBaseline>) => void) => {
      const root = createBaseline(); mutate(root); localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(root)); expect(adapter.load().kind).toBe('unusable');
    };
    invalid((root) => { root.scenarios['scenario-plan-increase'].plans[0]!.quantity = 1000 as unknown as string; });
    invalid((root) => { root.scenarios['scenario-plan-increase'].planningDate = '2026-02-30'; });
    invalid((root) => { root.scenarios['scenario-plan-increase'].isoWeek = '2026-W54'; });
    invalid((root) => { root.scenarios['scenario-plan-increase'].isoWeek = '2026-W00'; });
    invalid((root) => { root.scenarios['scenario-plan-increase'].materials[0]!.leadTimeDays = -1; });
    invalid((root) => { root.scenarios['scenario-plan-increase'].materials[0]!.leadTimeDays = 1.5; });
    invalid((root) => { root.deliveryRecords[0]!.actualReceiptDate = '2026-11-31'; });
  });
});

describe('stored production edits', () => {
  it('loads legacy roots and Completed rows and recovers from missing or unknown statuses', () => {
    const root = createBaseline();
    const plan = root.scenarios[root.activeScenarioId].plans[0]!;
    const adapter = createLocalStorage(localStorage);
    adapter.save(root);
    expect(adapter.load()).toEqual({ kind: 'valid', root });
    plan.status = 'completed';
    adapter.save(root);
    expect(adapter.load()).toEqual({ kind: 'valid', root });
    for (const status of [undefined, 'done', null]) {
      Object.assign(plan, { status });
      adapter.save(root);
      expect(adapter.load().kind).toBe('unusable');
    }
  });
  it.each([-1, 0.25, Number.MIN_VALUE, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 1])('loads a legacy revision of %s and rejects unsafe updates', (revision) => {
    const root = createBaseline();
    const scenario = root.scenarios[root.activeScenarioId];
    scenario.revision = revision;
    const adapter = createLocalStorage(localStorage);
    adapter.save(root);
    const loaded = adapter.load();
    if (loaded.kind !== 'valid') throw new Error(loaded.kind);
    const plan = scenario.plans[0]!;
    const command = { ...captureEditContext(loaded.root, plan.id), commandId: 'unsafe', quantity: '1200', productionDate: plan.productionDate };
    expect(updateOutstandingPlan(loaded.root, adapter, command)).toEqual({ kind: 'stale-revision' });
    expect(adapter.load()).toEqual({ kind: 'valid', root });
  });
  it('rejects malformed histories, conflicting identities, inconsistent tuples and impossible receipts', () => {
    const root = createBaseline();
    const scenario = root.scenarios[root.activeScenarioId];
    scenario.revision = 3;
    const planId = scenario.plans[0]!.id;
    const tuple = ['initial', scenario.id, scenario.isoWeek, 1, planId, '1200', '2026-11-12'];
    const receipt = { commandId: 'saved', scenarioId: scenario.id, planId, committedRevision: 2 };
    const record = { fingerprint: JSON.stringify(tuple), receipt };
    const adapter = createLocalStorage(localStorage);
    const load = (overrides: object) => {
      localStorage.setItem(APP_STORAGE_KEY, JSON.stringify({ ...root, ...overrides }));
      return adapter.load().kind;
    };
    expect(load({ planEdits: [record] })).toBe('valid');
    const duplicateRevision = { ...record, receipt: { ...receipt, commandId: 'other-command' } };
    expect(load({ planEdits: [record, duplicateRevision] })).toBe('unusable');
    expect(load({ epoch: '', planEdits: [] })).toBe('unusable');
    expect(load({ epoch: null })).toBe('unusable');
    for (const planEdits of [null, {}, [null], [record, record], [{ ...record, extra: 'unknown' }], [{ fingerprint: '{', receipt }]]) {
      expect(load({ planEdits })).toBe('unusable');
    }
    for (const changed of [{ commandId: '' }, { scenarioId: 'unknown' }, { planId: 'unknown' }, { committedRevision: 3 }, { committedRevision: '2' }]) {
      expect(load({ planEdits: [{ ...record, receipt: { ...receipt, ...changed } }] })).toBe('unusable');
    }
    for (const [index, invalid] of [[0, 'old'], [1, 'unknown'], [2, '2026-W00'], [3, 1.5], [3, -1], [4, 7], [5, '01200'], [5, 1200], [6, '2026-11-16']] as const) {
      const broken = [...tuple];
      broken[index] = invalid;
      expect(load({ planEdits: [{ ...record, fingerprint: JSON.stringify(broken) }] })).toBe('unusable');
    }
    scenario.revision = 1;
    expect(load({ planEdits: [record] })).toBe('unusable');
    scenario.revision = 3;
    scenario.plans.push({ ...scenario.plans[0]! });
    expect(load({ planEdits: [record] })).toBe('unusable');
    scenario.plans = [];
    expect(load({ planEdits: [record] })).toBe('unusable');
  });
});
