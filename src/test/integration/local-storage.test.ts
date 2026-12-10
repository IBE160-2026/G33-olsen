import { describe, expect, it } from 'vitest';
import { APP_STORAGE_KEY, createLocalStorage } from '../../adapters/browser-storage/local-storage';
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
