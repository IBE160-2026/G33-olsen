import Decimal from 'decimal.js';
import { parseDateOnly, subtractCalendarDays } from '../mrp/date-only';
import type { MaterialAssessment, RowAssessment } from '../mrp/types';
import { summarizeDeliveryHistory } from './summary';
import type { DeliveryRecord } from '../types/demo';

export type SupplierRisk = {
  code: 'repeat-delay-could-reach-or-miss' | 'historical-supplier-risk';
  basis: RowAssessment;
  comparisonDate: string;
  validCount: number;
  averageLeadTime: string;
  lateCount: number;
  greatestDelay: number;
};

export const riskDeadlineUnavailable = 'Supplier Risk is unavailable: a valid current deadline is required to compare historical delay.';

export function assessSupplierRisk(material: MaterialAssessment, records: readonly DeliveryRecord[]): { risk?: SupplierRisk; diagnostic?: string } {
  if (!material.supplier || !material.recommendedOrderQuantity || !new Decimal(material.recommendedOrderQuantity).gt(0)) return {};
  const history = summarizeDeliveryHistory(records, material.supplier, material.material, material.leadTimeDays);
  if (!history.validCount || history.averageLeadTime === undefined || !history.lateCount || !history.greatestDelay) return {};
  const basis = material.rows.find((row) => row.netNeed !== undefined && new Decimal(row.netNeed).gt(0));
  if (!basis || !parseDateOnly(basis.productionDate)) return {};
  if (!parseDateOnly(material.latestSafeOrderDate)) return { diagnostic: riskDeadlineUnavailable };
  const comparisonDate = subtractCalendarDays(material.latestSafeOrderDate!, -history.greatestDelay);
  if (!comparisonDate) return {};
  return { risk: { code: comparisonDate >= basis.productionDate ? 'repeat-delay-could-reach-or-miss' : 'historical-supplier-risk', basis, comparisonDate, validCount: history.validCount, averageLeadTime: history.averageLeadTime, lateCount: history.lateCount, greatestDelay: history.greatestDelay } };
}
