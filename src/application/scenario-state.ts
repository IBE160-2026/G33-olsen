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
  if ((root.goodsReceipts ?? []).some((item) => item.commandId === command.commandId) || (root.completions ?? []).some((item) => item.commandId === command.commandId)) return { kind: 'id-conflict' };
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


import { previewReceipt, type ReceiptInput } from '../domain/mrp/receipt-preview';
import { formatDecimal, parseDecimal } from '../domain/mrp/decimal';
import type { GoodsReceiptRecord } from '../domain/types/demo';

export interface ReceiptCommand {
  epoch: string; scenarioId: ScenarioId; expectedRevision: number;
  commandId: string; deliveryId: string; input: ReceiptInput;
}
export type ReceiptOutcome =
  | { kind: 'committed' | 'replayed'; root: DemoRoot; receipt: GoodsReceiptRecord }
  | { kind: 'rejected'; message: string }
  | { kind: 'save-failed'; message: string };
const receiptConflict = 'Cannot post receipt: receipt ID already exists with different content.';
function normalizedReceipt(input: ReceiptInput): ReceiptInput | undefined {
  if (!input || typeof input.receiptId !== 'string' || typeof input.materialId !== 'string' || typeof input.supplier !== 'string'
      || typeof input.unit !== 'string' || typeof input.total !== 'string' || typeof input.rejected !== 'string'
      || typeof input.receiptDate !== 'string' || typeof input.orderDate !== 'string' || typeof input.orderUnknown !== 'boolean'
      || typeof input.confirmedDate !== 'string') return undefined;
  const total = parseDecimal(input.total), rejected = parseDecimal(input.rejected);
  if (!total || !rejected) return undefined;
  return { receiptId: input.receiptId.trim(), materialId: input.materialId, supplier: input.supplier, unit: input.unit,
    total: formatDecimal(total), rejected: formatDecimal(rejected), receiptDate: input.receiptDate,
    orderDate: input.orderUnknown ? '' : input.orderDate, orderUnknown: input.orderUnknown, confirmedDate: input.confirmedDate };
}
export function postGoodsReceipt(root: DemoRoot, storage: StoragePort, command: ReceiptCommand): ReceiptOutcome {
  const reject = (message: string): ReceiptOutcome => ({ kind: 'rejected', message });
  if (!command || typeof command.commandId !== 'string' || !command.commandId.trim() || command.commandId !== command.commandId.trim()
      || typeof command.deliveryId !== 'string' || !command.deliveryId.trim() || command.deliveryId !== command.deliveryId.trim()) return reject('Cannot post receipt: invalid command identity.');
  if (command.epoch !== (root.epoch ?? INITIAL_EPOCH) || command.scenarioId !== root.activeScenarioId) return reject('The scenario or reset context changed. Open a new receipt.');
  const input = normalizedReceipt(command.input);
  if (!input || !input.receiptId || input.receiptId !== command.input.receiptId.trim()) return reject('Cannot post receipt: invalid receipt identity or quantities.');
  const records = root.goodsReceipts ?? [];
  const existing = records.find((item) => item.input.receiptId === input.receiptId);
  const commandMatch = records.find((item) => item.commandId === command.commandId);
  if ((root.planEdits ?? []).some((item) => item.receipt.commandId === command.commandId) || (root.completions ?? []).some((item) => item.commandId === command.commandId)) return reject('Cannot post receipt: command ID already exists.');
  const equal = (item: GoodsReceiptRecord) => item.scenarioId === command.scenarioId && JSON.stringify(item.input) === JSON.stringify(input);
  if (existing && !equal(existing)) return reject(receiptConflict);
  if (commandMatch && (!equal(commandMatch) || commandMatch.deliveryId !== command.deliveryId || commandMatch.expectedRevision !== command.expectedRevision)) return reject('Cannot post receipt: command ID already exists with different content.');
  if (existing) {
    if (existing.commandId !== command.commandId) return reject('Cannot post receipt: receipt ID is already registered. Retry using the original command ID.');
    if (existing.deliveryId !== command.deliveryId) return reject('Cannot post receipt: receipt is linked to a different delivery ID.');
    return { kind: 'replayed', root, receipt: existing };
  }
  if (root.deliveryRecords.some((item) => item.id === command.deliveryId)) return reject('Cannot post receipt: delivery ID already exists.');
  const scenario = root.scenarios[command.scenarioId];
  if (!scenario || !Number.isSafeInteger(command.expectedRevision) || command.expectedRevision !== scenario.revision || scenario.revision >= Number.MAX_SAFE_INTEGER) return reject('The scenario changed. Preview the receipt again.');
  const result = previewReceipt(scenario, input);
  if (!result.preview) return reject(result.errors[0]?.message ?? 'Cannot post receipt.');
  const receipt: GoodsReceiptRecord = { commandId: command.commandId, deliveryId: command.deliveryId, scenarioId: command.scenarioId, epoch: command.epoch, expectedRevision: command.expectedRevision, committedRevision: scenario.revision + 1, input, accepted: result.preview.accepted, projected: result.preview.projected };
  const next: DemoRoot = { ...root, scenarios: { ...root.scenarios, [scenario.id]: { ...scenario, revision: receipt.committedRevision, materials: scenario.materials.map((item) => item.id === input.materialId ? { ...item, inventory: result.preview!.projected } : item) } }, goodsReceipts: [...records, receipt], deliveryRecords: [...root.deliveryRecords, { id: command.deliveryId, receiptId: input.receiptId, supplier: input.supplier, material: result.preview.material, orderSentDate: input.orderDate, confirmedDeliveryDate: input.confirmedDate, actualReceiptDate: input.receiptDate }] };
  const saved = storage.save(next);
  return saved.ok ? { kind: 'committed', root: next, receipt } : { kind: 'save-failed', message: saved.reason };
}


import { previewCompletion, type CompletionPreview } from '../domain/mrp/completion-preview';
import type { CompletionRecord } from '../domain/types/demo';

export interface CompletionCommand extends EditContext {
  commandId: string;
  product: string;
  quantity: string;
  productionDate: string;
  reviewed: CompletionPreview;
  conflictProceed: boolean;
}
export type CompletionOutcome =
  | { kind: 'committed' | 'replayed'; root: DemoRoot; completion: CompletionRecord }
  | { kind: 'rejected' | 'save-failed'; message: string };

export function postCompletion(root: DemoRoot, storage: StoragePort, command: CompletionCommand): CompletionOutcome {
  const reject = (message: string): CompletionOutcome => ({ kind: 'rejected', message });
  if (!command || typeof command.commandId !== 'string' || !command.commandId.trim() || command.commandId !== command.commandId.trim()) return reject('Invalid completion command.');
  if (command.epoch !== (root.epoch ?? INITIAL_EPOCH) || command.scenarioId !== root.activeScenarioId || command.isoWeek !== root.scenarios[root.activeScenarioId].isoWeek) return reject('The scenario or reset context changed. Open a new preview.');
  const records = root.completions ?? [];
  if ((root.planEdits ?? []).some((item) => item.receipt.commandId === command.commandId) || (root.goodsReceipts ?? []).some((item) => item.commandId === command.commandId)) return reject('This command ID is already in use.');
  const previous = records.find((item) => item.commandId === command.commandId);
  const facts = (item: CompletionCommand | CompletionRecord) => JSON.stringify([item.epoch, item.scenarioId, item.isoWeek, 'expectedScenarioRevision' in item ? item.expectedScenarioRevision : item.expectedRevision, item.planId, item.product, item.quantity, item.productionDate, item.reviewed, item.conflictProceed]);
  if (previous) return facts(previous) === facts(command) ? { kind: 'replayed', root, completion: previous } : reject('This command ID is already in use with different facts.');
  if (records.some((item) => item.scenarioId === command.scenarioId && item.planId === command.planId)) return reject('This production row is already completed.');
  const scenario = root.scenarios[command.scenarioId];
  if (!Number.isSafeInteger(scenario.revision) || scenario.revision < 0 || scenario.revision >= Number.MAX_SAFE_INTEGER || command.expectedScenarioRevision !== scenario.revision) return reject('The scenario changed. Open a new preview.');
  const plan = scenario.plans.find((item) => item.id === command.planId);
  if (!plan || plan.product !== command.product || plan.quantity !== command.quantity || plan.productionDate !== command.productionDate) return reject('Production facts changed. Open a new preview.');
  const reviewed = previewCompletion({ selectedIsoWeek: scenario.isoWeek, planningDate: scenario.planningDate, plans: scenario.plans, materials: scenario.materials.map((material) => ({ ...material, bomUnit: material.unit })) }, plan.id);
  if (reviewed.blocked || !reviewed.impactAvailable || JSON.stringify(reviewed) !== JSON.stringify(command.reviewed) || typeof command.conflictProceed !== 'boolean' || (reviewed.impacts.length > 0 && !command.conflictProceed)) return reject('The preview is invalid or changed. Open a new preview and review all stock and allocation facts.');
  const completion: CompletionRecord = { commandId: command.commandId, scenarioId: scenario.id, epoch: command.epoch, isoWeek: command.isoWeek, expectedRevision: scenario.revision, committedRevision: scenario.revision + 1, planId: plan.id, product: plan.product, quantity: plan.quantity, productionDate: plan.productionDate, reviewed, conflictProceed: command.conflictProceed, materialSnapshot: scenario.materials.map((m) => ({ id: m.id, name: m.name, unit: m.unit, bomQuantity: formatDecimal(parseDecimal(m.bomQuantity)!) })), impactRows: scenario.plans.filter((p) => reviewed.impacts.some((impact) => impact.rowId === p.id)).map((p) => ({ id: p.id, product: p.product, productionDate: p.productionDate })) };
  const next: DemoRoot = { ...root, scenarios: { ...root.scenarios, [scenario.id]: { ...scenario, revision: completion.committedRevision, plans: scenario.plans.map((p) => p.id === plan.id ? { ...p, status: 'completed' } : p), materials: scenario.materials.map((m) => ({ ...m, inventory: reviewed.materials.find((item) => item.id === m.id)!.projected! })) } }, completions: [...records, completion], legacyCompletedRows: root.legacyCompletedRows ?? scenarioIds.flatMap((id) => root.scenarios[id].plans.filter((p) => p.status === 'completed').map((p) => ({ scenarioId: id, planId: p.id }))) };
  const saved = storage.save(next);
  return saved.ok ? { kind: 'committed', root: next, completion } : { kind: 'save-failed', message: saved.reason };
}
