import { describe, expect, it } from 'vitest';
import { previewReceipt, type ReceiptInput } from '../../domain/mrp/receipt-preview';
import type { Scenario } from '../../domain/types/demo';

const scenario: Scenario = { id: 'scenario-packaging-shortage', name: 'Test', planningDate: '2026-11-12', isoWeek: '2026-W46', revision: 0, plans: [], materials: [{ id: 'cup', name: 'Yogurt cup', unit: 'cup', bomQuantity: '1', inventory: '650', supplier: 'PackForm AS', leadTimeDays: 4 }] };
const input: ReceiptInput = { receiptId: 'r1', materialId: 'cup', supplier: 'PackForm AS', unit: 'cup', total: '500', rejected: '20', receiptDate: '2026-11-12', orderDate: '2026-11-08', orderUnknown: false, confirmedDate: '2026-11-13' };

describe('receipt preview', () => {
  it('calculates exact stock impact without changing context', () => {
    const before = JSON.stringify(scenario);
    expect(previewReceipt(scenario, input).preview).toMatchObject({ accepted: '480', stock: '650', projected: '1130' });
    expect(JSON.stringify(scenario)).toBe(before);
    expect(previewReceipt(scenario, { ...input, total: '1.003', rejected: '0.002' }).preview).toMatchObject({ accepted: '1.001', projected: '651.001' });
    expect(previewReceipt(scenario, { ...input, rejected: '500' }).preview?.accepted).toBe('0');
    expect(previewReceipt(scenario, { ...input, rejected: '0' }).preview).toMatchObject({ accepted: '500', projected: '1150' });
    const nearLimit = { ...scenario, materials: [{ ...scenario.materials[0], inventory: '999999999999.999' }] };
    expect(previewReceipt(nearLimit, { ...input, total: '0.001', rejected: '0' }).preview?.projected).toBe('1000000000000');
    expect(previewReceipt(nearLimit, { ...input, total: '0.002', rejected: '0' }).preview).toBeUndefined();
  });
  it('rejects invalid precision, limits, units and dates', () => {
    for (const patch of [{ total: '1.0001' }, { rejected: '501' }, { unit: 'kg' }, { total: '1000000000000' }, { receiptDate: '2026-11-13' }, { receiptDate: '2026-02-30' }, { orderDate: '' }, { orderDate: '2026-11-13' }, { confirmedDate: '2026-11-07' }, { confirmedDate: 'bad' }]) {
      expect(previewReceipt(scenario, { ...input, ...patch }).preview).toBeUndefined();
    }
  });
  it('clears unknown order from the preview and marks it incomplete', () => {
    expect(previewReceipt(scenario, { ...input, orderUnknown: true, orderDate: 'bad' }).preview).toMatchObject({ orderDate: undefined, deliveryStatus: 'Incomplete delivery record' });
  });
});
