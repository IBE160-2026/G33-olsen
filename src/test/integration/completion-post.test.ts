import { describe, expect, it } from 'vitest';
import { createBaseline } from '../../domain/demo/baseline';
import { captureEditContext, postCompletion, postGoodsReceipt, updateOutstandingPlan, resetDemoData, selectScenario, type CompletionCommand, type ReceiptCommand } from '../../application/scenario-state';
import { previewCompletion } from '../../domain/mrp/completion-preview';
import { isDemoRoot } from '../../adapters/browser-storage/local-storage';
import type { DemoRoot } from '../../domain/types/demo';
import type { StoragePort } from '../../ports/storage';

function setup() {
  const root = createBaseline();
  root.activeScenarioId = 'scenario-packaging-shortage';
  const scenario = root.scenarios[root.activeScenarioId];
  const plan = scenario.plans[0]!;
  plan.quantity = '800';
  scenario.materials.find((m) => m.name === 'Yogurt cup')!.inventory = '1130';
  const reviewed = previewCompletion({ selectedIsoWeek: scenario.isoWeek, planningDate: scenario.planningDate, plans: scenario.plans, materials: scenario.materials.map((m) => ({ ...m, bomUnit: m.unit })) }, plan.id);
  const command: CompletionCommand = { ...captureEditContext(root, plan.id), commandId: 'completion', product: plan.product, quantity: plan.quantity, productionDate: plan.productionDate, reviewed, conflictProceed: false };
  let writes = 0;
  const storage: StoragePort = { load: () => ({ kind: 'missing' }), save: () => { writes++; return { ok: true }; } };
  return { root, scenario, command, storage, writes: () => writes };
}

describe('production completion', () => {
  it('atomically consumes every material and replays after reload', () => {
    const { root, command, storage, writes } = setup();
    const first = postCompletion(root, storage, command);
    expect(first.kind).toBe('committed');
    if (first.kind !== 'committed') throw Error('failed');
    const scenario = first.root.scenarios[command.scenarioId];
    expect(scenario.materials.map((m) => m.inventory)).toEqual(['20', '330', '50', '100']);
    expect(scenario.plans[0]!.status).toBe('completed');
    const reloaded = JSON.parse(JSON.stringify(first.root));
    expect(isDemoRoot(reloaded)).toBe(true);
    expect(postCompletion(reloaded, storage, command).kind).toBe('replayed');
    expect(postCompletion(reloaded, storage, { ...command, quantity: '801' }).kind).toBe('rejected');
    expect(postCompletion(reloaded, storage, { ...command, commandId: 'other' }).kind).toBe('rejected');
    expect(writes()).toBe(1);
    reloaded.completions[0].reviewed.materials[0].consumption = '999';
    expect(isDemoRoot(reloaded)).toBe(false);
  });
  it('blocks stale and insufficient facts and leaves state intact on failed save and retry', () => {
    const { root, command, storage, writes } = setup();
    const snapshot = JSON.stringify(root);
    expect(postCompletion(root, storage, { ...command, expectedScenarioRevision: 99 }).kind).toBe('rejected');
    expect(postCompletion(root, storage, { ...command, epoch: 'old' }).kind).toBe('rejected');
    const shortage = structuredClone(root);
    shortage.scenarios[command.scenarioId].materials[0]!.inventory = '0';
    expect(postCompletion(shortage, storage, command).kind).toBe('rejected');
    expect(postCompletion(root, { ...storage, save: () => ({ ok: false, reason: 'failed' }) }, command).kind).toBe('save-failed');
    expect(JSON.stringify(root)).toBe(snapshot);
    expect(postCompletion(root, storage, command).kind).toBe('committed');
    expect(writes()).toBe(1);
  });
});

it('requires explicit conflict decision and records only the selected row', () => {
  const { root, scenario, storage } = setup();
  scenario.plans[0]!.productionDate = '2026-11-10';
  const later = { ...scenario.plans[0]!, id: 'later', quantity: '500', productionDate: '2026-11-12' };
  scenario.plans.push(later);
  scenario.materials.forEach((m) => { m.inventory = m.unit === 'cup' ? '1000' : '10000'; });
  const reviewed = previewCompletion({ selectedIsoWeek: scenario.isoWeek, planningDate: scenario.planningDate, plans: scenario.plans, materials: scenario.materials.map((m) => ({ ...m, bomUnit: m.unit })) }, later.id);
  expect(reviewed.impacts.find((impact) => impact.unit === 'cup')?.additionalShortage).toBe('300');
  const command: CompletionCommand = { ...captureEditContext(root, later.id), commandId: 'conflict', product: later.product, quantity: later.quantity, productionDate: later.productionDate, reviewed, conflictProceed: false };
  expect(postCompletion(root, storage, command).kind).toBe('rejected');
  const result = postCompletion(root, storage, { ...command, conflictProceed: true });
  expect(result.kind).toBe('committed');
  if (result.kind !== 'committed') throw Error('failed');
  expect(result.root.scenarios[scenario.id].plans.map((p) => p.status)).toEqual(['outstanding', 'completed']);
  expect(result.root.scenarios[scenario.id].materials.find((m) => m.unit === 'cup')?.inventory).toBe('500');
  expect(isDemoRoot(JSON.parse(JSON.stringify(result.root)))).toBe(true);
});


function completionCommand(root: DemoRoot, commandId = 'complete-lifecycle'): CompletionCommand {
  const scenario = root.scenarios[root.activeScenarioId];
  const plan = scenario.plans[0]!;
  return { ...captureEditContext(root, plan.id), commandId, product: plan.product, quantity: plan.quantity, productionDate: plan.productionDate, conflictProceed: false,
    reviewed: previewCompletion({ selectedIsoWeek: scenario.isoWeek, planningDate: scenario.planningDate, plans: scenario.plans, materials: scenario.materials.map((m) => ({ ...m, bomUnit: m.unit })) }, plan.id) };
}
function receiptCommand(root: DemoRoot, commandId = 'receipt-command'): ReceiptCommand {
  const scenario = root.scenarios[root.activeScenarioId];
  const material = scenario.materials.find((m) => m.unit === 'cup')!;
  return { epoch: root.epoch ?? 'initial', scenarioId: scenario.id, expectedRevision: scenario.revision, commandId, deliveryId: 'new-delivery', input: { receiptId: 'new-receipt', materialId: material.id, supplier: material.supplier, unit: material.unit, total: '500', rejected: '20', receiptDate: scenario.planningDate, orderDate: '', orderUnknown: true, confirmedDate: '' } };
}
function memoryPort(initial: DemoRoot) {
  const clone = (root: DemoRoot): DemoRoot => JSON.parse(JSON.stringify(root));
  let stored = clone(initial), writes = 0;
  const storage: StoragePort = { load: () => ({ kind: 'valid', root: clone(stored) }), save: (root) => { stored = clone(root); writes++; return { ok: true }; } };
  return { storage, read: () => clone(stored), writes: () => writes };
}

it.each([{ opening: '650', quantity: '800', remaining: '330' }, { opening: '1000', quantity: '500', remaining: '980' }])('posts a real receipt then completion from $opening to $remaining, retaining isolated history', ({ opening, quantity, remaining }) => {
  const root = createBaseline(); root.activeScenarioId = 'scenario-packaging-shortage';
  const scenario = root.scenarios[root.activeScenarioId]; scenario.plans[0]!.quantity = quantity;
  scenario.materials.find((m) => m.unit === 'cup')!.inventory = opening;
  const otherBefore = structuredClone(root.scenarios['scenario-plan-increase']);
  const port = memoryPort(root), receipt = receiptCommand(root);
  const received = postGoodsReceipt(root, port.storage, receipt);
  if (received.kind !== 'committed') throw Error('receipt failed');
  const completion = completionCommand(received.root);
  const result = postCompletion(received.root, port.storage, completion);
  if (result.kind !== 'committed') throw Error('completion failed');
  expect(result.root.scenarios[scenario.id].materials.find((m) => m.unit === 'cup')!.inventory).toBe(remaining);
  expect(result.root.scenarios['scenario-plan-increase']).toEqual(otherBefore);
  expect(result.root.deliveryRecords).toEqual(received.root.deliveryRecords);
  expect(result.root.goodsReceipts).toEqual(received.root.goodsReceipts);
  expect(result.root.completions).toHaveLength(1);
  expect(port.writes()).toBe(2);
  expect(isDemoRoot(port.read())).toBe(true);
});

it('replays completion and prior receipt after later changes and reload without writing', () => {
  const { root } = setup();
  const port = memoryPort(root), completion = completionCommand(root);
  const first = postCompletion(root, port.storage, completion);
  if (first.kind !== 'committed') throw Error('completion failed');
  const receipt = receiptCommand(first.root);
  const later = postGoodsReceipt(first.root, port.storage, receipt);
  if (later.kind !== 'committed') throw Error('receipt failed');
  const reloaded = port.read();
  expect(isDemoRoot(reloaded)).toBe(true);
  expect(postCompletion(reloaded, port.storage, completion).kind).toBe('replayed');
  expect(postGoodsReceipt(reloaded, port.storage, receipt).kind).toBe('replayed');
  expect(port.writes()).toBe(2);
});

it('rejects old contexts after switching and resetting, and retains all state on failure', () => {
  const { root } = setup(); const command = completionCommand(root); const port = memoryPort(root);
  const switched = selectScenario({ kind: 'ready', root }, port.storage, 'scenario-plan-increase');
  if (switched.kind !== 'ready') throw Error('switch failed');
  const snapshot = JSON.stringify(switched.root), writes = port.writes();
  expect(postCompletion(switched.root, port.storage, command).kind).toBe('rejected');
  expect(JSON.stringify(port.read())).toBe(snapshot); expect(port.writes()).toBe(writes);
  const reset = resetDemoData(switched, port.storage);
  if (reset.kind !== 'ready') throw Error('reset failed');
  expect(postCompletion(reset.root, port.storage, command).kind).toBe('rejected');
  expect(reset.root.completions ?? []).toEqual([]);
  expect(port.read()).toEqual(reset.root);
});

it('rejects command identity collisions across edits, receipts and completions in both directions', () => {
  const { root } = setup(); const port = memoryPort(root); const plan = root.scenarios[root.activeScenarioId].plans[0]!;
  const edit = { ...captureEditContext(root, plan.id), commandId: 'edit-id', quantity: plan.quantity, productionDate: plan.productionDate };
  const edited = updateOutstandingPlan(root, port.storage, edit);
  if (edited.kind !== 'committed') throw Error('edit failed');
  expect(postCompletion(edited.root, port.storage, completionCommand(edited.root, edit.commandId)).kind).toBe('rejected');
  const receipt = receiptCommand(edited.root);
  const received = postGoodsReceipt(edited.root, port.storage, receipt);
  if (received.kind !== 'committed') throw Error('receipt failed');
  expect(postCompletion(received.root, port.storage, completionCommand(received.root, receipt.commandId)).kind).toBe('rejected');
  const command = completionCommand(received.root);
  const completed = postCompletion(received.root, port.storage, command);
  if (completed.kind !== 'committed') throw Error('completion failed');
  expect(postGoodsReceipt(completed.root, port.storage, { ...receiptCommand(completed.root, command.commandId), deliveryId: 'another-delivery', input: { ...receipt.input, receiptId: 'another-receipt' } }).kind).toBe('rejected');
  expect(updateOutstandingPlan(completed.root, port.storage, { ...edit, commandId: command.commandId, expectedScenarioRevision: completed.root.scenarios[root.activeScenarioId].revision }).kind).toBe('id-conflict');
  expect(port.writes()).toBe(3);
});

it('accepts old v1 history and rejects malformed completion links, command collisions and revision', () => {
  const { root } = setup(); delete root.completions; delete root.goodsReceipts;
  expect(isDemoRoot(JSON.parse(JSON.stringify(root)))).toBe(true);
  const port = memoryPort(root), result = postCompletion(root, port.storage, completionCommand(root));
  if (result.kind !== 'committed') throw Error('completion failed');
  const clone = () => structuredClone(result.root);
  const badRow = clone(); badRow.completions![0]!.planId = 'missing';
  const badRevision = clone(); badRevision.completions![0]!.committedRevision++;
  const badEpoch = clone(); badEpoch.completions![0]!.epoch = 'retired';
  const duplicate = clone(); duplicate.completions!.push(structuredClone(duplicate.completions![0]!));
  const badStock = clone(); badStock.completions![0]!.reviewed.materials[0]!.projected = '999';
  for (const corrupt of [badRow, badRevision, badEpoch, duplicate, badStock]) expect(isDemoRoot(corrupt)).toBe(false);
});

it('preserves persisted receipt history and every scenario after a failed completion save', () => {
  const { root } = setup(); const port = memoryPort(root);
  const received = postGoodsReceipt(root, port.storage, receiptCommand(root));
  if (received.kind !== 'committed') throw Error('receipt failed');
  const before = port.read(), input = JSON.stringify(received.root), count = port.writes();
  const failed = postCompletion(received.root, { ...port.storage, save: () => ({ ok: false, reason: 'storage unavailable' }) }, completionCommand(received.root));
  expect(failed).toEqual({ kind: 'save-failed', message: 'storage unavailable' });
  expect(port.read()).toEqual(before);
  expect(JSON.stringify(received.root)).toBe(input);
  expect(port.writes()).toBe(count);
  const retry = postCompletion(received.root, port.storage, completionCommand(received.root));
  expect(retry.kind).toBe('committed');
  expect(port.writes()).toBe(count + 1);
});

it('validates the saved BOM and immutable snapshots while accepting later mutable facts', () => {
  const { root, scenario, storage } = setup();
  scenario.plans[0]!.productionDate = '2026-11-10';
  const selected = { ...scenario.plans[0]!, id: 'later', quantity: '500', productionDate: '2026-11-12' };
  scenario.plans.push(selected);
  scenario.materials.forEach((m) => { m.inventory = m.unit === 'cup' ? '1000' : '10000'; });
  const command = { ...completionCommand(root), ...captureEditContext(root, selected.id), product: selected.product, quantity: selected.quantity, productionDate: selected.productionDate, conflictProceed: true,
    reviewed: previewCompletion({ selectedIsoWeek: scenario.isoWeek, planningDate: scenario.planningDate, plans: scenario.plans, materials: scenario.materials.map((m) => ({ ...m, bomUnit: m.unit })) }, selected.id) };
  const result = postCompletion(root, storage, command);
  if (result.kind !== 'committed') throw Error('completion failed');
  const clone = () => JSON.parse(JSON.stringify(result.root)) as DemoRoot;
  const changed = clone();
  changed.scenarios[scenario.id].materials[0]!.bomQuantity = '0.2';
  changed.scenarios[scenario.id].materials[0]!.name = 'Later renamed material';
  changed.scenarios[scenario.id].plans[0]!.productionDate = '2026-11-11';
  expect(isDemoRoot(changed)).toBe(true);
  const falseConsumption = clone();
  const line = falseConsumption.completions![0]!.reviewed.materials.find((m) => m.unit === 'cup')!;
  line.consumption = '499'; line.projected = '501';
  const falseName = clone(); falseName.completions![0]!.reviewed.materials[0]!.name = 'invented';
  const badImpactUnit = clone(); badImpactUnit.completions![0]!.reviewed.impacts[0]!.unit = 'kg';
  const badImpactDate = clone(); badImpactDate.completions![0]!.reviewed.impacts[0]!.date = '2026-11-11';
  const badImpactRow = clone(); badImpactRow.completions![0]!.reviewed.impacts[0]!.rowId = 'missing';
  const negative = clone(); Object.assign(negative.completions![0]!.reviewed.impacts[0]!, { before: '1', after: '-1', additionalShortage: '2' });
  const noncanonical = clone(); noncanonical.completions![0]!.reviewed.impacts[0]!.before = '800.0';
  const missing = clone(); missing.completions = [];
  const nullHistory = clone() as unknown as Record<string, unknown>; nullHistory.completions = null;
  for (const corrupt of [falseConsumption, falseName, badImpactUnit, badImpactDate, badImpactRow, negative, noncanonical, missing, nullHistory]) expect(isDemoRoot(corrupt)).toBe(false);
});

it('preserves legacy completed rows when first creating completion-aware history', () => {
  const { root, storage } = setup();
  const oldPlan = root.scenarios['scenario-plan-increase'].plans[0]!;
  oldPlan.status = 'completed';
  expect(isDemoRoot(JSON.parse(JSON.stringify(root)))).toBe(true);
  const result = postCompletion(root, storage, completionCommand(root));
  if (result.kind !== 'committed') throw Error('completion failed');
  expect(isDemoRoot(JSON.parse(JSON.stringify(result.root)))).toBe(true);
});
