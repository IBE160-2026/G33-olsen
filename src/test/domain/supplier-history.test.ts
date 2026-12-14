import { describe, expect, it } from 'vitest';
import { createBaseline } from '../../domain/demo/baseline';
import { classifyDelivery, summarizeDeliveryHistory } from '../../domain/supplier-history/summary';
import type { DeliveryRecord } from '../../domain/types/demo';

const record: DeliveryRecord = { id: 'one', supplier: 'S', material: 'M', orderSentDate: '2024-02-28', confirmedDeliveryDate: '', actualReceiptDate: '2024-03-01' };
describe('supplier history', () => {
  it('summarizes the seeded pairs without changing records', () => {
    const records = createBaseline().deliveryRecords;
    const before = structuredClone(records);
    expect(summarizeDeliveryHistory(records, 'DairyPack AS', 'Yogurt lid', 3)).toMatchObject({ validCount: 1, averageLeadTime: '6.0', lateCount: 1, greatestDelay: 3 });
    expect(summarizeDeliveryHistory(records, 'PackForm AS', 'Yogurt lid', 4)).toMatchObject({ validCount: 2, averageLeadTime: '4.5', lateCount: 1, greatestDelay: 1 });
    expect(records).toEqual(before);
  });
  it('classifies in required order, including early and equal promises', () => {
    expect(classifyDelivery({ ...record, orderSentDate: '', actualReceiptDate: 'bad' }).status).toBe('Incomplete delivery record');
    expect(classifyDelivery({ ...record, confirmedDeliveryDate: '2024-02-30' }).status).toBe('Invalid delivery date');
    expect(classifyDelivery({ ...record, confirmedDeliveryDate: '2024-02-27' }).status).toBe('Invalid delivery date sequence');
    expect(classifyDelivery({ ...record, actualReceiptDate: '2024-02-27' }).status).toBe('Invalid delivery date sequence');
    const summary = summarizeDeliveryHistory([{ ...record, confirmedDeliveryDate: '2024-03-02' }, { ...record, id: 'two', confirmedDeliveryDate: '2024-03-01' }], 'S', 'M');
    expect(summary).toMatchObject({ validCount: 2, averageLeadTime: '2.0', lateCount: 0, greatestDelay: 0 });
  });
  it('retains partial facts and rounds half up', () => {
    const records = Array.from({ length: 20 }, (_, index) => ({ ...record, id: String(index), actualReceiptDate: index === 0 ? '2024-02-29' : '2024-02-28' }));
    const result = summarizeDeliveryHistory(records, 'S', 'M', -1);
    expect(result).toMatchObject({ validCount: 20, averageLeadTime: '0.1', lateCount: undefined, greatestDelay: undefined, diagnostic: 'Late-delivery statistics are unavailable: lead time is required for S and M when promised date is absent.' });
    expect(summarizeDeliveryHistory([{ ...record, orderSentDate: '' }], 'S', 'M').validCount).toBe(0);
  });
});

describe('supplier and material boundaries', () => {
  it('matches whitespace consistently, separates materials, and compares no-promise deliveries to fixed lead time', () => {
    const records = [
      { ...record, supplier: ' S ', material: ' M ', actualReceiptDate: '2024-02-29' },
      { ...record, id: 'late', actualReceiptDate: '2024-03-02' },
      { ...record, id: 'other', material: 'Other', actualReceiptDate: '2024-03-10' },
    ];
    expect(summarizeDeliveryHistory(records, 'S', 'M', 2)).toMatchObject({ validCount: 2, averageLeadTime: '2.0', lateCount: 1, greatestDelay: 1 });
    expect(summarizeDeliveryHistory(records, 'S', 'Other', 2)).toMatchObject({ validCount: 1, lateCount: 1, greatestDelay: 9 });
  });
  it('handles histories larger than the JavaScript argument limit', () => {
    const records = Array.from({ length: 150_000 }, (_, id) => ({ ...record, id: String(id) }));
    expect(summarizeDeliveryHistory(records, 'S', 'M', 1)).toMatchObject({ validCount: 150_000, greatestDelay: 1 });
  });
});
