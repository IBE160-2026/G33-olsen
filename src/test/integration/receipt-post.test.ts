import { describe, expect, it } from 'vitest';
import { createBaseline } from '../../domain/demo/baseline';
import { postGoodsReceipt, updateOutstandingPlan, captureEditContext, resetDemoData, selectScenario, type ReceiptCommand } from '../../application/scenario-state';
import { createLocalStorage, isDemoRoot } from '../../adapters/browser-storage/local-storage';
import type { StoragePort } from '../../ports/storage';

const setup = () => {
  const root = createBaseline();
  root.activeScenarioId = 'scenario-packaging-shortage';
  const scenario = root.scenarios[root.activeScenarioId];
  const material = scenario.materials.find((m) => m.name === 'Yogurt cup')!;
  const command: ReceiptCommand = { epoch: root.epoch ?? 'initial', scenarioId: scenario.id, expectedRevision: scenario.revision, commandId: 'cmd', deliveryId: 'delivery-new', input: { receiptId: 'receipt-new', materialId: material.id, supplier: material.supplier, unit: material.unit, total: '500.000', rejected: '20', receiptDate: scenario.planningDate, orderDate: '', orderUnknown: true, confirmedDate: '' } };
  let writes = 0;
  const storage: StoragePort = { load: () => ({ kind: 'missing' }), save: () => { writes++; return { ok: true }; } };
  return { root, command, storage, writes: () => writes };
};
describe('receipt posting', () => {
  it('posts once, validates persistence and replays without another write', () => {
    const { root, command, storage, writes } = setup();
    const first = postGoodsReceipt(root, storage, command);
    expect(first.kind).toBe('committed');
    if (first.kind !== 'committed') return;
    expect(first.root.scenarios[command.scenarioId].materials.find((m) => m.id === command.input.materialId)?.inventory).toBe('1130');
    expect(isDemoRoot(JSON.parse(JSON.stringify(first.root)))).toBe(true);
    const replay = postGoodsReceipt(first.root, storage, { ...command, input: { ...command.input, total: '500' } });
    expect(replay.kind).toBe('replayed');
    expect(writes()).toBe(1);
    expect(postGoodsReceipt(first.root, storage, { ...command, input: { ...command.input, rejected: '21' } })).toMatchObject({ kind: 'rejected', message: 'Cannot post receipt: receipt ID already exists with different content.' });
  });
  it('leaves the original state intact on failed save and accepts retry', () => {
    const { root, command, storage } = setup();
    const before = JSON.stringify(root);
    const failed = postGoodsReceipt(root, { ...storage, save: () => ({ ok: false, reason: 'failed' }) }, command);
    expect(failed.kind).toBe('save-failed');
    expect(JSON.stringify(root)).toBe(before);
    expect(postGoodsReceipt(root, storage, command).kind).toBe('committed');
  });
});

it('replays after reload and later changes, even when another receipt would overflow stock', () => {
  const { root, command, storage, writes } = setup();
  const first = postGoodsReceipt(root, storage, command);
  if (first.kind !== 'committed') throw new Error('first receipt failed');
  const later = JSON.parse(JSON.stringify(first.root)) as typeof root;
  later.scenarios[command.scenarioId].revision++;
  later.scenarios[command.scenarioId].materials.find((m) => m.id === command.input.materialId)!.inventory = '1000000000000';
  expect(isDemoRoot(later)).toBe(true);
  expect(postGoodsReceipt(later, storage, command).kind).toBe('replayed');
  expect(writes()).toBe(1);
});

it('rejects receipt, command, delivery and seeded-delivery collisions without writing', () => {
  const { root, command, storage, writes } = setup();
  const first = postGoodsReceipt(root, storage, command);
  if (first.kind !== 'committed') throw new Error('first receipt failed');
  const next = { ...command, expectedRevision: 1, commandId: 'other', deliveryId: 'other-delivery', input: { ...command.input, receiptId: 'other-receipt' } };
  expect(postGoodsReceipt(first.root, storage, { ...next, commandId: command.commandId }).kind).toBe('rejected');
  expect(postGoodsReceipt(first.root, storage, { ...next, deliveryId: command.deliveryId }).kind).toBe('rejected');
  expect(postGoodsReceipt(first.root, storage, { ...next, deliveryId: root.deliveryRecords[0]!.id }).kind).toBe('rejected');
  const other = { ...first.root, activeScenarioId: 'scenario-plan-increase' as const };
  expect(postGoodsReceipt(other, storage, { ...command, scenarioId: 'scenario-plan-increase' })).toMatchObject({ kind: 'rejected', message: 'Cannot post receipt: receipt ID already exists with different content.' });
  expect(postGoodsReceipt(other, storage, { ...next, scenarioId: 'scenario-plan-increase', expectedRevision: 0, commandId: command.commandId }).kind).toBe('rejected');
  expect(writes()).toBe(1);
});

it('posts distinct receipt identities separately, including zero accepted and optional dates', () => {
  const { root, command, storage } = setup();
  const first = postGoodsReceipt(root, storage, { ...command, input: { ...command.input, orderUnknown: false, orderDate: '2026-11-01', confirmedDate: '', rejected: '500' } });
  if (first.kind !== 'committed') throw new Error('first receipt failed');
  expect(first.receipt.accepted).toBe('0');
  expect(first.root.scenarios[command.scenarioId].materials.find((m) => m.id === command.input.materialId)?.inventory).toBe('650');
  const second = postGoodsReceipt(first.root, storage, { ...command, commandId: 'second-command', deliveryId: 'second-delivery', expectedRevision: 1, input: { ...command.input, receiptId: 'second-receipt', confirmedDate: '2026-11-10' } });
  if (second.kind !== 'committed') throw new Error('second receipt failed');
  expect(second.root.deliveryRecords).toHaveLength(root.deliveryRecords.length + 2);
  expect(second.root.deliveryRecords.at(-1)).toMatchObject({ orderSentDate: '', confirmedDeliveryDate: '2026-11-10', receiptId: 'second-receipt' });
  expect(isDemoRoot(second.root)).toBe(true);
});

it('rejects stale revision, scenario and epoch before saving', () => {
  const { root, command, storage, writes } = setup();
  for (const invalid of [ { ...command, expectedRevision: 1 }, { ...command, scenarioId: 'scenario-plan-increase' as const }, { ...command, epoch: 'retired' }, { ...command, commandId: '' } ]) {
    expect(postGoodsReceipt(root, storage, invalid).kind).toBe('rejected');
  }
  expect(writes()).toBe(0);
});

it('rejects broken, missing and conflicting links on load', () => {
  const { root, command, storage } = setup();
  const result = postGoodsReceipt(root, storage, command);
  if (result.kind !== 'committed') throw new Error('receipt failed');
  const clone = () => JSON.parse(JSON.stringify(result.root)) as typeof result.root;
  const noDelivery = clone(); noDelivery.deliveryRecords.pop();
  const wrongLink = clone(); wrongLink.deliveryRecords.at(-1)!.receiptId = 'wrong';
  const wrongFacts = clone(); wrongFacts.deliveryRecords.at(-1)!.supplier = 'wrong';
  const duplicate = clone(); duplicate.deliveryRecords.push({ ...duplicate.deliveryRecords.at(-1)! });
  const missingRecord = clone(); delete missingRecord.goodsReceipts;
  const malformed = clone(); malformed.goodsReceipts![0]!.projected = 'not a decimal';
  for (const corrupted of [noDelivery, wrongLink, wrongFacts, duplicate, missingRecord, malformed]) expect(isDemoRoot(corrupted)).toBe(false);
});


it('preserves older v1 data and existing plan-edit replay history across receipt and reload', () => {
  const { root, command, storage } = setup();
  const plan = root.scenarios[command.scenarioId].plans[0]!;
  const edit = { ...captureEditContext(root, plan.id), commandId: 'old-edit', quantity: '800', productionDate: plan.productionDate };
  const edited = updateOutstandingPlan(root, storage, edit);
  if (edited.kind !== 'committed') throw new Error('plan edit failed');
  const oldV1 = JSON.parse(JSON.stringify(edited.root)) as typeof root;
  delete oldV1.goodsReceipts;
  expect(isDemoRoot(oldV1)).toBe(true);
  const posted = postGoodsReceipt(oldV1, storage, { ...command, expectedRevision: oldV1.scenarios[command.scenarioId].revision });
  if (posted.kind !== 'committed') throw new Error('receipt failed');
  const reloaded = JSON.parse(JSON.stringify(posted.root)) as typeof root;
  expect(isDemoRoot(reloaded)).toBe(true);
  expect(updateOutstandingPlan(reloaded, storage, edit).kind).toBe('replayed');
  expect(postGoodsReceipt(oldV1, storage, { ...command, commandId: 'old-edit' }).kind).toBe('rejected');
});

it('replays an earlier receipt after a later valid posting', () => {
  const { root, command, storage, writes } = setup();
  const first = postGoodsReceipt(root, storage, command);
  if (first.kind !== 'committed') throw new Error('first failed');
  const second = postGoodsReceipt(first.root, storage, { ...command, commandId: 'cmd-2', deliveryId: 'delivery-2', expectedRevision: 1, input: { ...command.input, receiptId: 'receipt-2' } });
  if (second.kind !== 'committed') throw new Error('second failed');
  const loaded = JSON.parse(JSON.stringify(second.root)) as typeof root;
  expect(isDemoRoot(loaded)).toBe(true);
  expect(postGoodsReceipt(loaded, storage, command).kind).toBe('replayed');
  expect(writes()).toBe(2);
});


it('keeps the persisted root on storage failure and commits once on retry', () => {
  const { root, command } = setup();
  let raw = JSON.stringify(root);
  let fail = true;
  const backend = { getItem: () => raw, setItem: (_key: string, value: string) => { if (fail) throw new Error('quota'); raw = value; } } as unknown as Storage;
  const storage = createLocalStorage(backend);
  const before = raw;
  expect(postGoodsReceipt(root, storage, command).kind).toBe('save-failed');
  expect(raw).toBe(before);
  fail = false;
  const result = postGoodsReceipt(root, storage, command);
  expect(result.kind).toBe('committed');
  const loaded = storage.load();
  expect(loaded.kind).toBe('valid');
  if (loaded.kind !== 'valid') throw new Error('reload failed');
  expect(postGoodsReceipt(loaded.root, storage, command).kind).toBe('replayed');
  expect(loaded.root.goodsReceipts).toHaveLength(1);
});

it('rejects a pending receipt after scenario switch or confirmed reset', () => {
  const { root, command, storage, writes } = setup();
  const switched = selectScenario({ kind: 'ready', root }, storage, 'scenario-plan-increase');
  if (switched.kind !== 'ready') throw new Error('switch failed');
  expect(postGoodsReceipt(switched.root, storage, command).kind).toBe('rejected');
  const reset = resetDemoData({ kind: 'ready', root }, storage);
  if (reset.kind !== 'ready') throw new Error('reset failed');
  const returned = selectScenario(reset, storage, command.scenarioId);
  if (returned.kind !== 'ready') throw new Error('switch failed');
  expect(postGoodsReceipt(returned.root, storage, command).kind).toBe('rejected');
  expect(writes()).toBe(3);
});


it('rejects malformed receipt records and enforces one-to-one links', () => {
  const { root, command, storage } = setup();
  const result = postGoodsReceipt(root, storage, command);
  if (result.kind !== 'committed') throw new Error('receipt failed');
  const clone = () => JSON.parse(JSON.stringify(result.root)) as typeof result.root;
  const extraLink = clone(); extraLink.deliveryRecords.push({ ...extraLink.deliveryRecords.at(-1)!, id: 'second-link' });
  const nullRecords = clone() as unknown as Record<string, unknown>; nullRecords.goodsReceipts = null;
  const impossible = clone(); impossible.goodsReceipts![0]!.projected = '479';
  const spacedCommand = clone(); spacedCommand.goodsReceipts![0]!.commandId = ' cmd ';
  const spacedDelivery = clone(); spacedDelivery.goodsReceipts![0]!.deliveryId = ' delivery-new ';
  spacedDelivery.deliveryRecords.at(-1)!.id = ' delivery-new ';
  for (const corrupted of [extraLink, nullRecords, impossible, spacedCommand, spacedDelivery]) expect(isDemoRoot(corrupted)).toBe(false);
  expect(isDemoRoot(root)).toBe(true);
});

it('rejects a fresh command for the same receipt and changed revision on original command', () => {
  const { root, command, storage, writes } = setup();
  const first = postGoodsReceipt(root, storage, command);
  if (first.kind !== 'committed') throw new Error('receipt failed');
  expect(postGoodsReceipt(first.root, storage, { ...command, commandId: 'fresh-command', deliveryId: 'fresh-delivery' })).toMatchObject({ kind: 'rejected', message: 'Cannot post receipt: receipt ID is already registered. Retry using the original command ID.' });
  expect(postGoodsReceipt(first.root, storage, { ...command, expectedRevision: 1 }).kind).toBe('rejected');
  expect(postGoodsReceipt(first.root, storage, command).kind).toBe('replayed');
  expect(first.root.goodsReceipts).toHaveLength(1);
  expect(writes()).toBe(1);
});
