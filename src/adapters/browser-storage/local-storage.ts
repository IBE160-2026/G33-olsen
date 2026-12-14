import { parseDecimal, MAX_MATERIAL_QUANTITY, formatDecimal } from '../../domain/mrp/decimal';
import { previewReceipt } from '../../domain/mrp/receipt-preview';
import { isInIsoWeek, isoWeekBounds, parseDateOnly } from '../../domain/mrp/date-only';
import { productionQuantity } from '../../domain/mrp/production-edit';
import { INITIAL_EPOCH, scenarioIds, type DemoRoot, type ScenarioId } from '../../domain/types/demo';
import type { LoadResult, StoragePort } from '../../ports/storage';

export const APP_STORAGE_KEY = 'prosjektmelk.demo.v1';

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const hasOnlyKeys = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).every((key) => keys.includes(key));
const isDateOnly = (value: unknown): value is string => typeof value === 'string' && Boolean(parseDateOnly(value));
const isIsoWeek = (value: unknown): value is string => typeof value === 'string' && Boolean(isoWeekBounds(value));
const isRevision = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const isIdentity = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isScenarioId = (value: unknown): value is ScenarioId => typeof value === 'string' && (scenarioIds as readonly string[]).includes(value);
const isPlan = (value: unknown) => isRecord(value)
  && hasOnlyKeys(value, ['id', 'product', 'productionDate', 'quantity', 'status'])
  && typeof value.id === 'string' && typeof value.product === 'string' && isDateOnly(value.productionDate)
  && typeof value.quantity === 'string' && (value.status === 'outstanding' || value.status === 'completed');
const isMaterial = (value: unknown) => isRecord(value)
  && hasOnlyKeys(value, ['id', 'name', 'unit', 'bomQuantity', 'inventory', 'supplier', 'leadTimeDays'])
  && typeof value.id === 'string' && typeof value.name === 'string'
  && ['kg', 'cup', 'seal', 'lid'].includes(value.unit as string)
  && typeof value.bomQuantity === 'string' && typeof value.inventory === 'string'
  && typeof value.supplier === 'string' && typeof value.leadTimeDays === 'number'
  && Number.isInteger(value.leadTimeDays) && value.leadTimeDays >= 0;
const isDeliveryRecord = (value: unknown) => isRecord(value)
  && hasOnlyKeys(value, ['id', 'supplier', 'material', 'orderSentDate', 'confirmedDeliveryDate', 'actualReceiptDate', 'receiptId'])
  && typeof value.id === 'string' && typeof value.supplier === 'string' && typeof value.material === 'string'
  && (value.orderSentDate === '' || isDateOnly(value.orderSentDate)) && (value.confirmedDeliveryDate === '' || isDateOnly(value.confirmedDeliveryDate)) && isDateOnly(value.actualReceiptDate)
  && (!('receiptId' in value) || isIdentity(value.receiptId));
const isScenario = (value: unknown, id: ScenarioId) => isRecord(value)
  && hasOnlyKeys(value, ['id', 'name', 'planningDate', 'isoWeek', 'revision', 'plans', 'materials'])
  && value.id === id && typeof value.name === 'string' && isDateOnly(value.planningDate)
  && isIsoWeek(value.isoWeek)
  && typeof value.revision === 'number' && Array.isArray(value.plans) && value.plans.every(isPlan)
  && Array.isArray(value.materials) && value.materials.every(isMaterial);

function validEditHistory(history: unknown, epoch: string, scenarios: DemoRoot['scenarios']): boolean {
  if (!Array.isArray(history)) return false;
  const ids = new Set<string>();
  const committedRevisions = new Set<string>();
  return history.every((entry: unknown) => {
    if (!isRecord(entry) || !hasOnlyKeys(entry, ['receipt', 'fingerprint']) || typeof entry.fingerprint !== 'string') return false;
    const receipt = entry.receipt;
    if (!isRecord(receipt) || !hasOnlyKeys(receipt, ['commandId', 'scenarioId', 'planId', 'committedRevision'])) return false;
    if (!isIdentity(receipt.commandId) || !isScenarioId(receipt.scenarioId) || !isIdentity(receipt.planId)
        || !isRevision(receipt.committedRevision) || ids.has(receipt.commandId)) return false;
    const revisionKey = `${receipt.scenarioId}/${receipt.committedRevision}`;
    if (committedRevisions.has(revisionKey)) return false;
    ids.add(receipt.commandId);
    committedRevisions.add(revisionKey);
    let tuple: unknown;
    try { tuple = JSON.parse(entry.fingerprint); } catch { return false; }
    if (!Array.isArray(tuple) || tuple.length !== 7 || JSON.stringify(tuple) !== entry.fingerprint) return false;
    const [savedEpoch, scenarioId, week, revision, planId, quantity, date] = tuple;
    const scenario = scenarios[receipt.scenarioId];
    const parsed = productionQuantity(quantity);
    return savedEpoch === epoch && scenarioId === receipt.scenarioId && planId === receipt.planId
      && isRevision(revision) && revision + 1 === receipt.committedRevision && isRevision(scenario.revision) && receipt.committedRevision <= scenario.revision
      && scenario.plans.filter((plan) => plan.id === planId).length === 1
      && isIsoWeek(week) && isDateOnly(date) && isInIsoWeek(date, week) && 'quantity' in parsed && parsed.quantity === quantity;
  });
}

function validScenarios(value: unknown): value is DemoRoot['scenarios'] {
  return isRecord(value) && Object.keys(value).length === scenarioIds.length && scenarioIds.every((id) => isScenario(value[id], id));
}

function validReceipts(root: Record<string, unknown>, epoch: string, scenarios: DemoRoot['scenarios']): boolean {
  if (!Array.isArray(root.deliveryRecords)) return false;
  const deliveries = root.deliveryRecords as DemoRoot['deliveryRecords'];
  if (new Set(deliveries.map((d) => d.id)).size !== deliveries.length) return false;
  const records = 'goodsReceipts' in root ? root.goodsReceipts : [];
  if (!Array.isArray(records)) return false;
  const linkedDeliveries = new Map<string, string>();
  const receiptIds = new Set<string>(), commands = new Set<string>(), deliveryIds = new Set<string>(), revisions = new Set<string>();
  const edits = Array.isArray(root.planEdits) ? root.planEdits as DemoRoot['planEdits'] : [];
  return records.every((item: unknown) => {
    if (!isRecord(item) || !hasOnlyKeys(item, ['commandId', 'deliveryId', 'scenarioId', 'epoch', 'expectedRevision', 'committedRevision', 'input', 'accepted', 'projected'])
      || !isIdentity(item.commandId) || item.commandId !== item.commandId.trim() || !isIdentity(item.deliveryId) || item.deliveryId !== item.deliveryId.trim() || !isScenarioId(item.scenarioId) || item.epoch !== epoch
      || !isRevision(item.expectedRevision) || item.committedRevision !== item.expectedRevision + 1
      || item.committedRevision > scenarios[item.scenarioId].revision || !isRecord(item.input)
      || !hasOnlyKeys(item.input, ['receiptId', 'materialId', 'supplier', 'unit', 'total', 'rejected', 'receiptDate', 'orderDate', 'orderUnknown', 'confirmedDate'])
      || !isIdentity(item.input.receiptId) || !isIdentity(item.input.materialId) || !isIdentity(item.input.supplier) || !isIdentity(item.input.unit)
      || typeof item.input.total !== 'string' || typeof item.input.rejected !== 'string' || typeof item.input.receiptDate !== 'string'
      || typeof item.input.orderDate !== 'string' || typeof item.input.orderUnknown !== 'boolean' || typeof item.input.confirmedDate !== 'string'
      || typeof item.accepted !== 'string' || typeof item.projected !== 'string'
      || receiptIds.has(item.input.receiptId) || commands.has(item.commandId) || deliveryIds.has(item.deliveryId)
      || edits?.some((edit) => edit.receipt.commandId === item.commandId || (edit.receipt.scenarioId === item.scenarioId && edit.receipt.committedRevision === item.committedRevision))) return false;
    const revisionKey = `${item.scenarioId}/${item.committedRevision}`;
    const projected = parseDecimal(item.projected);
    if (revisions.has(revisionKey) || !projected || projected.lt(0) || projected.gt(MAX_MATERIAL_QUANTITY) || formatDecimal(projected) !== item.projected) return false;
    revisions.add(revisionKey);
    const input = item.input as unknown as import('../../domain/mrp/receipt-preview').ReceiptInput;
    const scenario = scenarios[item.scenarioId];
    const preview = previewReceipt({ ...scenario, materials: scenario.materials.map((m) => ({ ...m, inventory: '0' })) }, input).preview;
    const delivery = deliveries.find((d) => d.id === item.deliveryId);
    if (!preview || projected.lt(preview.accepted) || preview.accepted !== item.accepted || preview.total !== input.total || preview.rejected !== input.rejected
      || !delivery || delivery.receiptId !== input.receiptId || delivery.material !== preview.material || delivery.supplier !== input.supplier
      || delivery.orderSentDate !== input.orderDate || delivery.confirmedDeliveryDate !== input.confirmedDate || delivery.actualReceiptDate !== input.receiptDate
      || (input.orderUnknown && input.orderDate !== '')) return false;
    receiptIds.add(input.receiptId); commands.add(item.commandId); deliveryIds.add(item.deliveryId); linkedDeliveries.set(input.receiptId, item.deliveryId);
    return true;
  }) && deliveries.every((delivery) => delivery.receiptId ? linkedDeliveries.get(delivery.receiptId) === delivery.id : Boolean(delivery.orderSentDate && delivery.confirmedDeliveryDate));
}

export const isDemoRoot = (value: unknown): value is DemoRoot => {
  if (!isRecord(value) || !hasOnlyKeys(value, ['version', 'activeScenarioId', 'scenarios', 'deliveryRecords', 'epoch', 'planEdits', 'goodsReceipts'])) return false;
  if (value.version !== 1 || !isScenarioId(value.activeScenarioId) || !validScenarios(value.scenarios)) return false;
  const epoch = 'epoch' in value ? value.epoch : INITIAL_EPOCH;
  if (!isIdentity(epoch)) return false;
  return Array.isArray(value.deliveryRecords) && value.deliveryRecords.every(isDeliveryRecord)
    && (!('planEdits' in value) || validEditHistory(value.planEdits, epoch, value.scenarios))
    && validReceipts(value, epoch, value.scenarios);
};

export const createLocalStorage = (storage: Storage): StoragePort => ({
  load(): LoadResult {
    try {
      const raw = storage.getItem(APP_STORAGE_KEY);
      if (raw === null) return { kind: 'missing' };
      const parsed: unknown = JSON.parse(raw);
      return isDemoRoot(parsed) ? { kind: 'valid', root: parsed } : { kind: 'unusable', reason: 'Local demo data is incompatible.' };
    } catch {
      return { kind: 'unusable', reason: 'Local demo data cannot be read.' };
    }
  },
  save(root) {
    try {
      storage.setItem(APP_STORAGE_KEY, JSON.stringify(root));
      return { ok: true };
    } catch {
      return { ok: false, reason: 'Local demo data could not be saved. Check browser storage and try again.' };
    }
  },
});
