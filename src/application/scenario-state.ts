import { createBaseline } from '../domain/demo/baseline';
import { scenarioIds, type DemoRoot, type ScenarioId } from '../domain/types/demo';
import type { StoragePort } from '../ports/storage';

export type AppState = { kind: 'ready'; root: DemoRoot; notice?: string } | { kind: 'recovery'; message: string };
export const initialize = (storage: StoragePort): AppState => { const loaded = storage.load(); if (loaded.kind === 'unusable') return { kind: 'recovery', message: 'Local demo data cannot be used. Reset demo data to continue.' }; if (loaded.kind === 'valid') return { kind: 'ready', root: loaded.root }; const root = createBaseline(); const saved = storage.save(root); return saved.ok ? { kind: 'ready', root } : { kind: 'recovery', message: saved.reason }; };
export const selectScenario = (state: AppState, storage: StoragePort, id: string): AppState => { if (state.kind !== 'ready') return state; if (!(scenarioIds as readonly string[]).includes(id)) return { kind: 'recovery', message: 'Local demo data cannot be used. Reset demo data to continue.' }; const root = { ...state.root, activeScenarioId: id as ScenarioId }; const saved = storage.save(root); return saved.ok ? { kind: 'ready', root } : { ...state, notice: saved.reason }; };
export const resetDemoData = (state: AppState, storage: StoragePort): AppState => { const root = createBaseline(); const saved = storage.save(root); return saved.ok ? { kind: 'ready', root, notice: 'Demo data restored.' } : state.kind === 'recovery' ? { kind: 'recovery', message: saved.reason } : { ...state, notice: saved.reason }; };
