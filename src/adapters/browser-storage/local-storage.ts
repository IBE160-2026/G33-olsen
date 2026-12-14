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

function validCompletions(root: Record<string, unknown>, epoch: string, scenarios: DemoRoot['scenarios']): boolean {
  if (!('completions' in root) && !('legacyCompletedRows' in root)) return true;
  const records = root.completions, legacy = root.legacyCompletedRows;
  if (!Array.isArray(records) || !Array.isArray(legacy)) return false;
  const commands = new Set<string>(), rows = new Set<string>(), revisions = new Set<string>();
  const edits = (root.planEdits ?? []) as NonNullable<DemoRoot['planEdits']>;
  const receipts = (root.goodsReceipts ?? []) as NonNullable<DemoRoot['goodsReceipts']>;
  const validRecords = records.every((value: unknown) => {
    if (!isRecord(value) || !hasOnlyKeys(value, ['commandId', 'scenarioId', 'epoch', 'isoWeek', 'expectedRevision', 'committedRevision', 'planId', 'product', 'quantity', 'productionDate', 'reviewed', 'conflictProceed', 'materialSnapshot', 'impactRows'])
      || !isIdentity(value.commandId) || value.commandId !== value.commandId.trim() || !isScenarioId(value.scenarioId) || value.epoch !== epoch || !isIsoWeek(value.isoWeek)
      || !isRevision(value.expectedRevision) || value.committedRevision !== value.expectedRevision + 1 || value.committedRevision > scenarios[value.scenarioId].revision
      || !isIdentity(value.planId) || !isIdentity(value.product) || !isDateOnly(value.productionDate) || !isInIsoWeek(value.productionDate, value.isoWeek)
      || typeof value.quantity !== 'string' || typeof value.conflictProceed !== 'boolean' || !Array.isArray(value.materialSnapshot) || !Array.isArray(value.impactRows) || !isRecord(value.reviewed)
      || !hasOnlyKeys(value.reviewed, ['errors', 'materials', 'impacts', 'impactAvailable', 'blocked']) || value.reviewed.blocked !== false || value.reviewed.impactAvailable !== true
      || !Array.isArray(value.reviewed.errors) || value.reviewed.errors.length !== 0 || !Array.isArray(value.reviewed.materials) || !value.reviewed.materials.length || !Array.isArray(value.reviewed.impacts)
      || (value.reviewed.impacts.length > 0 && !value.conflictProceed)) return false;
    const quantity = productionQuantity(value.quantity);
    if (!('quantity' in quantity) || quantity.quantity !== value.quantity) return false;
    const scenario = scenarios[value.scenarioId];
    const matching = scenario.plans.filter((p) => p.id === value.planId);
    if (matching.length !== 1 || matching[0].status !== 'completed' || matching[0].product !== value.product || matching[0].quantity !== value.quantity || matching[0].productionDate !== value.productionDate) return false;
    const rowKey = `${value.scenarioId}/${value.planId}`, revKey = `${value.scenarioId}/${value.committedRevision}`;
    if (commands.has(value.commandId) || rows.has(rowKey) || revisions.has(revKey) || edits.some((e) => e.receipt.commandId === value.commandId || (e.receipt.scenarioId === value.scenarioId && e.receipt.committedRevision === value.committedRevision)) || receipts.some((r) => r.commandId === value.commandId || (r.scenarioId === value.scenarioId && r.committedRevision === value.committedRevision))) return false;
    const snapshots = value.materialSnapshot;
    const impactRows = value.impactRows;
    if (snapshots.length !== scenario.materials.length || !snapshots.every((m: unknown) => isRecord(m) && hasOnlyKeys(m, ['id', 'name', 'unit', 'bomQuantity']) && isIdentity(m.id) && isIdentity(m.name) && ['kg', 'cup', 'seal', 'lid'].includes(m.unit as string) && typeof m.bomQuantity === 'string' && Boolean(parseDecimal(m.bomQuantity) && parseDecimal(m.bomQuantity)!.gt(0) && parseDecimal(m.bomQuantity)!.lte(1000000) && formatDecimal(parseDecimal(m.bomQuantity)!) === m.bomQuantity)) || new Set(snapshots.map((m) => m.id)).size !== snapshots.length) return false;
    if (!impactRows.every((r: unknown) => isRecord(r) && hasOnlyKeys(r, ['id', 'product', 'productionDate']) && isIdentity(r.id) && isIdentity(r.product) && isDateOnly(r.productionDate) && isInIsoWeek(r.productionDate, value.isoWeek as string) && r.id !== value.planId && scenario.plans.some((p) => p.id === r.id)) || new Set(impactRows.map((r) => r.id)).size !== impactRows.length) return false;
    const ids = new Set<string>();
    if (!value.reviewed.materials.every((m: unknown) => {
      if (!isRecord(m) || !hasOnlyKeys(m, ['id', 'name', 'unit', 'consumption', 'stock', 'projected', 'errors']) || !isIdentity(m.id) || !isIdentity(m.name) || !['kg', 'cup', 'seal', 'lid'].includes(m.unit as string) || !Array.isArray(m.errors) || m.errors.length || ids.has(m.id)) return false;
      const material = scenario.materials.find((item) => item.id === m.id);
      const snapshot = snapshots.find((item) => item.id === m.id);
      if (!material || !snapshot || snapshot.name !== m.name || snapshot.unit !== m.unit || typeof m.consumption !== 'string' || typeof m.stock !== 'string' || typeof m.projected !== 'string') return false;
      const consumption = parseDecimal(m.consumption), stock = parseDecimal(m.stock), projected = parseDecimal(m.projected);
      if (!consumption || !stock || !projected || !consumption.eq(parseDecimal(snapshot.bomQuantity)!.mul(value.quantity as string)) || consumption.lte(0) || stock.gt(MAX_MATERIAL_QUANTITY) || projected.lt(0) || !stock.minus(consumption).eq(projected) || formatDecimal(consumption) !== m.consumption || formatDecimal(stock) !== m.stock || formatDecimal(projected) !== m.projected) return false;
      ids.add(m.id); return true;
    }) || ids.size !== scenario.materials.length) return false;
    if (!value.reviewed.impacts.every((impact: unknown) => {
      if (!isRecord(impact) || !hasOnlyKeys(impact, ['material', 'unit', 'rowId', 'product', 'date', 'before', 'after', 'additionalShortage']) || !isIdentity(impact.material) || !isIdentity(impact.unit) || !isIdentity(impact.rowId) || !isIdentity(impact.product) || !isDateOnly(impact.date) || typeof impact.before !== 'string' || typeof impact.after !== 'string' || typeof impact.additionalShortage !== 'string') return false;
      const row = impactRows.find((r) => r.id === impact.rowId);
      const material = snapshots.find((m) => m.name === impact.material && m.unit === impact.unit);
      const before = parseDecimal(impact.before), after = parseDecimal(impact.after), shortage = parseDecimal(impact.additionalShortage);
      return Boolean(row && row.product === impact.product && row.productionDate === impact.date && material && before && after && shortage && before.gte(0) && after.gte(0) && before.lte(MAX_MATERIAL_QUANTITY) && after.lte(MAX_MATERIAL_QUANTITY) && shortage.gt(0) && before.minus(after).eq(shortage) && formatDecimal(before) === impact.before && formatDecimal(after) === impact.after && formatDecimal(shortage) === impact.additionalShortage);
    }) || impactRows.some((row) => !value.reviewed || !(value.reviewed as { impacts: { rowId: string }[] }).impacts.some((impact) => impact.rowId === row.id))) return false;
    commands.add(value.commandId); rows.add(rowKey); revisions.add(revKey); return true;
  });
  if (!validRecords) return false;
  const legacyRows = new Set<string>();
  if (!legacy.every((entry: unknown) => {
    if (!isRecord(entry) || !hasOnlyKeys(entry, ['scenarioId', 'planId']) || !isScenarioId(entry.scenarioId) || !isIdentity(entry.planId)) return false;
    const key = `${entry.scenarioId}/${entry.planId}`;
    if (legacyRows.has(key) || rows.has(key) || !scenarios[entry.scenarioId].plans.some((p) => p.id === entry.planId && p.status === 'completed')) return false;
    legacyRows.add(key); return true;
  })) return false;
  return scenarioIds.every((id) => scenarios[id].plans.every((p) => p.status !== 'completed' || rows.has(`${id}/${p.id}`) || legacyRows.has(`${id}/${p.id}`)));
}

export const isDemoRoot = (value: unknown): value is DemoRoot => {
  if (!isRecord(value) || !hasOnlyKeys(value, ['version', 'activeScenarioId', 'scenarios', 'deliveryRecords', 'epoch', 'planEdits', 'goodsReceipts', 'completions', 'legacyCompletedRows'])) return false;
  if (value.version !== 1 || !isScenarioId(value.activeScenarioId) || !validScenarios(value.scenarios)) return false;
  const epoch = 'epoch' in value ? value.epoch : INITIAL_EPOCH;
  if (!isIdentity(epoch)) return false;
  return Array.isArray(value.deliveryRecords) && value.deliveryRecords.every(isDeliveryRecord)
    && (!('planEdits' in value) || validEditHistory(value.planEdits, epoch, value.scenarios))
    && validReceipts(value, epoch, value.scenarios)
    && validCompletions(value, epoch, value.scenarios);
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
