import Decimal from 'decimal.js';
import { calendarDayDifference, parseDateOnly } from '../mrp/date-only';
import type { DeliveryRecord } from '../types/demo';

export type DeliveryClassification =
  | { record: DeliveryRecord; status: 'Valid delivery record'; actualLeadTime: number }
  | { record: DeliveryRecord; status: 'Incomplete delivery record' | 'Invalid delivery date' | 'Invalid delivery date sequence' };

export function classifyDelivery(record: DeliveryRecord): DeliveryClassification {
  const { orderSentDate, actualReceiptDate, confirmedDeliveryDate } = record;
  if (!orderSentDate || !actualReceiptDate) return { record, status: 'Incomplete delivery record' };
  if (!parseDateOnly(orderSentDate) || !parseDateOnly(actualReceiptDate) || (confirmedDeliveryDate && !parseDateOnly(confirmedDeliveryDate))) {
    return { record, status: 'Invalid delivery date' };
  }
  const actualLeadTime = calendarDayDifference(actualReceiptDate, orderSentDate)!;
  if (actualLeadTime < 0 || (confirmedDeliveryDate && calendarDayDifference(confirmedDeliveryDate, orderSentDate)! < 0)) {
    return { record, status: 'Invalid delivery date sequence' };
  }
  return { record, status: 'Valid delivery record', actualLeadTime };
}

export function deliveryDelay(record: DeliveryRecord, actualLeadTime: number, fixedLeadTime?: number): number | undefined {
  if (record.confirmedDeliveryDate) return Math.max(0, calendarDayDifference(record.actualReceiptDate, record.confirmedDeliveryDate)!);
  if (typeof fixedLeadTime !== 'number' || !Number.isSafeInteger(fixedLeadTime) || fixedLeadTime < 0) return undefined;
  return Math.max(0, actualLeadTime - fixedLeadTime);
}

export function summarizeDeliveryHistory(records: readonly DeliveryRecord[], supplier: string, material: string, fixedLeadTime?: number) {
  const classified = records.filter((record) => record.supplier.trim() === supplier.trim() && record.material.trim() === material.trim()).map(classifyDelivery);
  const valid = classified.filter((item): item is Extract<DeliveryClassification, { status: 'Valid delivery record' }> => item.status === 'Valid delivery record');
  const delays = valid.map(({ record, actualLeadTime }) => deliveryDelay(record, actualLeadTime, fixedLeadTime));
  const unavailable = delays.some((delay) => delay === undefined);
  return {
    classified,
    validCount: valid.length,
    averageLeadTime: valid.length ? new Decimal(valid.reduce((sum, item) => sum + item.actualLeadTime, 0)).div(valid.length).toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toFixed(1) : undefined,
    lateCount: valid.length && !unavailable ? delays.filter((delay) => delay !== undefined && delay > 0).length : undefined,
    greatestDelay: valid.length && !unavailable ? delays.reduce<number>((greatest, delay) => Math.max(greatest, delay ?? 0), 0) : undefined,
    diagnostic: unavailable ? `Late-delivery statistics are unavailable: lead time is required for ${supplier} and ${material} when promised date is absent.` : undefined,
  };
}
