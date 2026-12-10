import { scenarioIds, type DemoRoot, type ScenarioId } from '../../domain/types/demo';
import type { LoadResult, StoragePort } from '../../ports/storage';

export const APP_STORAGE_KEY = 'prosjektmelk.demo.v1';

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const hasOnlyKeys = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).every((key) => keys.includes(key));
const isDateOnly = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day;
};
const isIsoWeek = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-W(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const dec28 = new Date(Date.UTC(year, 11, 28));
  const day = dec28.getUTCDay() || 7;
  dec28.setUTCDate(dec28.getUTCDate() + 4 - day);
  const week53 = Math.ceil(((dec28.getTime() - Date.UTC(dec28.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
  return week >= 1 && week <= week53;
};
const isScenarioId = (value: unknown): value is ScenarioId => typeof value === 'string' && (scenarioIds as readonly string[]).includes(value);
const isPlan = (value: unknown) => isRecord(value)
  && hasOnlyKeys(value, ['id', 'product', 'productionDate', 'quantity', 'status'])
  && typeof value.id === 'string' && typeof value.product === 'string' && isDateOnly(value.productionDate)
  && typeof value.quantity === 'string' && value.status === 'outstanding';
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

export const isDemoRoot = (value: unknown): value is DemoRoot => {
  if (!isRecord(value) || !hasOnlyKeys(value, ['version', 'activeScenarioId', 'scenarios', 'deliveryRecords'])) return false;
  const scenarios = value.scenarios;
  if (value.version !== 1 || !isScenarioId(value.activeScenarioId) || !isRecord(scenarios) || !Array.isArray(value.deliveryRecords)) return false;
  return Object.keys(scenarios).length === scenarioIds.length
    && scenarioIds.every((id) => isScenario(scenarios[id], id))
    && value.deliveryRecords.every(isDeliveryRecord);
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
