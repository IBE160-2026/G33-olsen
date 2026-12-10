import { describe, expect, it } from 'vitest';
import { createLocalStorage } from '../../adapters/browser-storage/local-storage';
import { initialize, resetDemoData, selectScenario } from '../../application/scenario-state';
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
