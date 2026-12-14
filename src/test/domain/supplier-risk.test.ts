import { describe, expect, it } from 'vitest';
import { createBaseline } from '../../domain/demo/baseline';
import { assessWeek } from '../../domain/mrp/assess-week';
import { explainMaterial } from '../../domain/mrp/standard-explanation';
import { assessSupplierRisk, riskDeadlineUnavailable } from '../../domain/supplier-history/risk';
import { expectedScenario } from '../fixtures/mrp-fixtures';
import { explainWeeklyMaterial } from '../../application/weekly-assessment';

const records = createBaseline().deliveryRecords;
const material = assessWeek(expectedScenario('scenario-delayed-delivery')).materials.find((item) => item.material === 'Yogurt lid')!;

describe('historical supplier risk', () => {
  it('uses the first positive row, preserves MRP and renders exact evidence and ordered choices', () => {
    const before = structuredClone(material);
    const risk = assessSupplierRisk(material, records).risk!;
    expect(risk).toMatchObject({ code: 'repeat-delay-could-reach-or-miss', comparisonDate: '2026-11-10', greatestDelay: 3, basis: { productionDate: '2026-11-10' } });
    expect(material).toEqual(before);
    expect(material).toMatchObject({ recommendedOrderQuantity: '100', latestSafeOrderDate: '2026-11-07' });
    const explanation = explainMaterial('2026-W46', material, risk);
    expect(explanation.sentences.join(' ')).toContain('DairyPack AS has 1 valid complete deliveries with average actual lead time 6.0 days, 1 late deliveries, and a greatest recorded delay of 3 calendar days.');
    expect(explanation.options).toEqual(['Contact the named supplier', 'Seek expedited or alternative supply', 'Change the production plan', 'Accept the displayed supplier risk']);
    expect(assessSupplierRisk({ ...material, latestSafeOrderDate: '2026-11-06' }, records).risk?.code).toBe('historical-supplier-risk');
  });
  it('suppresses nonqualifying, missing, and unrepresentable facts', () => {
    expect(assessSupplierRisk({ ...material, latestSafeOrderDate: undefined }, records)).toEqual({ diagnostic: riskDeadlineUnavailable });
    expect(assessSupplierRisk({ ...material, recommendedOrderQuantity: undefined }, records)).toEqual({});
    expect(assessSupplierRisk({ ...material, supplier: 'Other' }, records)).toEqual({});
    expect(assessSupplierRisk(material, records.map((r) => ({ ...r, orderSentDate: '' })))).toEqual({});
    expect(assessSupplierRisk({ ...material, leadTimeDays: undefined }, records.map((r) => ({ ...r, confirmedDeliveryDate: '' })))).toEqual({});
    expect(assessSupplierRisk({ ...material, latestSafeOrderDate: '9999-12-31' }, records)).toEqual({});
  });
  it('includes the unavailable deadline diagnostic in the Standard Explanation', () => {
    const incomplete = { ...material, latestSafeOrderDate: undefined, urgency: 'deadline-unavailable' as const };
    const scenario = createBaseline().scenarios['scenario-delayed-delivery'];
    const explanation = explainWeeklyMaterial(scenario, incomplete, records);
    expect(explanation.sentences).toContain('Supplier Risk is unavailable: a valid current deadline is required to compare historical delay.');
    expect(explanation.options).toEqual(['Change the production plan', 'Verify usable inventory']);
  });
  it('keeps partial-result choices when urgency is unavailable despite valid historical risk', () => {
    const incomplete = { ...material, urgency: 'deadline-unavailable' as const };
    const result = assessSupplierRisk(incomplete, records);
    expect(result.risk).toBeDefined();
    expect(explainMaterial('2026-W46', incomplete, result.risk).options).toEqual(['Change the production plan', 'Verify usable inventory']);
  });
  it('uses the first positive row rather than a fully covered row or a later shortage', () => {
    const base = material.rows[0]!;
    const rows = [
      { ...base, planId: 'covered', netNeed: '0', productionDate: '2026-11-09' },
      { ...base, planId: 'first', netNeed: '20', productionDate: '2026-11-10' },
      { ...base, planId: 'later', netNeed: '80', productionDate: '2026-11-12' },
    ];
    expect(assessSupplierRisk({ ...material, rows }, records).risk?.basis.planId).toBe('first');
    expect(assessSupplierRisk({ ...material, recommendedOrderQuantity: '0' }, records)).toEqual({});
    expect(assessSupplierRisk(material, records.map((r) => ({ ...r, material: 'different' })))).toEqual({});
  });
  it('responds to historical changes without mutating the assessment', () => {
    const before = structuredClone(material);
    const onTime = records.map((r) => r.supplier === material.supplier && r.material === material.material
      ? { ...r, confirmedDeliveryDate: r.actualReceiptDate } : r);
    expect(assessSupplierRisk(material, onTime)).toEqual({});
    expect(assessSupplierRisk(material, records).risk?.greatestDelay).toBe(3);
    expect(material).toEqual(before);
  });
});
