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
  && hasOnlyKeys(value, ['id', 'supplier', 'material', 'orderSentDate', 'confirmedDeliveryDate', 'actualReceiptDate'])
  && typeof value.id === 'string' && typeof value.supplier === 'string' && typeof value.material === 'string'
  && isDateOnly(value.orderSentDate) && isDateOnly(value.confirmedDeliveryDate) && isDateOnly(value.actualReceiptDate);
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

export const isDemoRoot = (value: unknown): value is DemoRoot => {
  if (!isRecord(value) || !hasOnlyKeys(value, ['version', 'activeScenarioId', 'scenarios', 'deliveryRecords', 'epoch', 'planEdits'])) return false;
  if (value.version !== 1 || !isScenarioId(value.activeScenarioId) || !validScenarios(value.scenarios)) return false;
  const epoch = 'epoch' in value ? value.epoch : INITIAL_EPOCH;
  if (!isIdentity(epoch)) return false;
  return Array.isArray(value.deliveryRecords) && value.deliveryRecords.every(isDeliveryRecord)
    && (!('planEdits' in value) || validEditHistory(value.planEdits, epoch, value.scenarios));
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
