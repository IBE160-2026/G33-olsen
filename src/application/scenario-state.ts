import { createBaseline } from '../domain/demo/baseline';
import { isInIsoWeek } from '../domain/mrp/date-only';
import { productionQuantity, validateProductionEdit, type PlanFieldError } from '../domain/mrp/production-edit';
import { INITIAL_EPOCH, scenarioIds, type DemoRoot, type PlanEditReceipt, type Scenario, type ScenarioId } from '../domain/types/demo';
import type { StoragePort } from '../ports/storage';

export { validateProductionEdit };

export type ReadyState = { kind: 'ready'; root: DemoRoot; notice?: string };
export type AppState = ReadyState | { kind: 'recovery'; message: string };
export const initialize = (storage: StoragePort): AppState => { const loaded = storage.load(); if (loaded.kind === 'unusable') return { kind: 'recovery', message: 'Local demo data cannot be used. Reset demo data to continue.' }; if (loaded.kind === 'valid') return { kind: 'ready', root: loaded.root }; const root = createBaseline(); const saved = storage.save(root); return saved.ok ? { kind: 'ready', root } : { kind: 'recovery', message: saved.reason }; };
export const selectScenario = (state: AppState, storage: StoragePort, id: string): AppState => { if (state.kind !== 'ready') return state; if (!(scenarioIds as readonly string[]).includes(id)) return { kind: 'recovery', message: 'Local demo data cannot be used. Reset demo data to continue.' }; const root = { ...state.root, activeScenarioId: id as ScenarioId }; const saved = storage.save(root); return saved.ok ? { kind: 'ready', root } : { ...state, notice: saved.reason }; };
export const resetDemoData = (state: AppState, storage: StoragePort): AppState => {
  const root = { ...createBaseline(), epoch: crypto.randomUUID(), planEdits: [] };
  const saved = storage.save(root);
  return saved.ok ? { kind: 'ready', root, notice: 'Demo data restored.' }
    : state.kind === 'recovery' ? { kind: 'recovery', message: saved.reason } : { ...state, notice: saved.reason };
};

export interface EditContext {
  epoch: string;
  scenarioId: ScenarioId;
  isoWeek: string;
  expectedScenarioRevision: number;
  planId: string;
}

export interface PlanEditCommand extends EditContext {
  commandId: string;
  quantity: string;
  productionDate: string;
}

export type EditRejection =
  | { kind: 'invalid-command' | 'stale-context' | 'id-conflict' | 'stale-revision' | 'invalid-row' | 'completed-row' }
  | { kind: 'invalid-fields'; errors: PlanFieldError[] }
  | { kind: 'save-failed'; message: string };

export type EditOutcome = EditRejection
  | { kind: 'committed' | 'replayed'; root: DemoRoot; receipt: PlanEditReceipt };

export const weeklyPlans = (scenario: Scenario) => scenario.plans.filter((plan) => isInIsoWeek(plan.productionDate, scenario.isoWeek));

export function captureEditContext(root: DemoRoot, planId: string): EditContext {
  const scenario = root.scenarios[root.activeScenarioId];
  return { epoch: root.epoch ?? INITIAL_EPOCH, scenarioId: scenario.id, isoWeek: scenario.isoWeek, expectedScenarioRevision: scenario.revision, planId };
}

function fingerprint(command: PlanEditCommand, quantity: string): string {
  return JSON.stringify([command.epoch, command.scenarioId, command.isoWeek, command.expectedScenarioRevision, command.planId, quantity, command.productionDate]);
}

function prepareEdit(root: DemoRoot, command: PlanEditCommand): EditOutcome {
  if (typeof command.commandId !== 'string' || !command.commandId.trim()) return { kind: 'invalid-command' };
  const scenario = root.scenarios[root.activeScenarioId];
  if (command.epoch !== (root.epoch ?? INITIAL_EPOCH) || command.scenarioId !== scenario.id || command.isoWeek !== scenario.isoWeek) {
    return { kind: 'stale-context' };
  }

  const history = root.planEdits ?? [];
  const previous = history.find(({ receipt }) => receipt.commandId === command.commandId);
  if (previous) {
    const parsed = productionQuantity(command.quantity);
    if (!('quantity' in parsed) || fingerprint(command, parsed.quantity) !== previous.fingerprint) return { kind: 'id-conflict' };
    return { kind: 'replayed', root, receipt: previous.receipt };
  }

  if (command.expectedScenarioRevision !== scenario.revision || !Number.isSafeInteger(scenario.revision)
      || scenario.revision < 0 || scenario.revision >= Number.MAX_SAFE_INTEGER) return { kind: 'stale-revision' };
  const matches = scenario.plans.filter((plan) => plan.id === command.planId);
  if (matches.length !== 1 || !command.planId.trim()) return { kind: 'invalid-row' };
  const plan = matches[0]!;
  if (plan.status === 'completed') return { kind: 'completed-row' };
  if (!isInIsoWeek(plan.productionDate, command.isoWeek)) return { kind: 'invalid-row' };

  const fields = validateProductionEdit(command.quantity, command.productionDate, command.isoWeek, plan.product);
  if ('errors' in fields) return { kind: 'invalid-fields', errors: fields.errors };
  const revision = scenario.revision + 1;
  const receipt = { commandId: command.commandId, scenarioId: scenario.id, planId: plan.id, committedRevision: revision };
  const updated = { ...plan, quantity: fields.quantity, productionDate: command.productionDate };
  const plans = scenario.plans.map((row) => row === plan ? updated : row);
  const next = {
    ...root,
    scenarios: { ...root.scenarios, [scenario.id]: { ...scenario, revision, plans } },
    planEdits: [...history, { fingerprint: fingerprint(command, fields.quantity), receipt }],
  };
  return { kind: 'committed', root: next, receipt };
}

export function updateOutstandingPlan(root: DemoRoot, storage: StoragePort, command: PlanEditCommand): EditOutcome {
  const result = prepareEdit(root, command);
  if (result.kind !== 'committed') return result;
  const saved = storage.save(result.root);
  return saved.ok ? result : { kind: 'save-failed', message: saved.reason };
}
