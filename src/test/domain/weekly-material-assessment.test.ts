import { describe, expect, it } from 'vitest';
import { assessWeek } from '../../domain/mrp/assess-week';
import { isInIsoWeek, subtractCalendarDays } from '../../domain/mrp/date-only';
import { expectedScenario, sequentialFixture } from '../fixtures/mrp-fixtures';

describe('weekly material assessment', () => {
  it.each([
    ['scenario-plan-increase', 'Blueberry puree', '45', '2026-11-07'],
    ['scenario-packaging-shortage', 'Yogurt cup', '150', '2026-11-08'],
    ['scenario-delayed-delivery', 'Yogurt lid', '100', '2026-11-07'],
  ] as const)('reproduces the documented %s shortage', (scenario, material, recommendation, deadline) => {
    const result = assessWeek(expectedScenario(scenario));
    const item = result.materials.find((candidate) => candidate.material === material);
    expect(item).toMatchObject({ recommendedOrderQuantity: recommendation, latestSafeOrderDate: deadline });
    expect(result.materials.filter((candidate) => candidate.material !== material).every((candidate) => candidate.urgency === 'no-shortage')).toBe(true);
  });

  it('allocates stock once in deterministic row order and excludes completed and out-of-week rows', () => {
    const item = assessWeek(sequentialFixture()).materials[0]!;
    expect(item.rows.map((row) => row.planId)).toEqual(['a', 'b', 'c']);
    expect(item.rows.map((row) => [row.availableQuantity, row.allocatedQuantity, row.netNeed])).toEqual([['75', '60', '0'], ['15', '15', '15'], ['0', '0', '45']]);
    expect(item).toMatchObject({ recommendedOrderQuantity: '60', latestSafeOrderDate: '2026-11-07' });
  });

  it('keeps valid quantities while a deadline becomes unavailable', () => {
    const fixture = sequentialFixture();
    fixture.materials[0]!.leadTimeDays = -1;
    const item = assessWeek(fixture).materials[0]!;
    expect(item.recommendedOrderQuantity).toBe('60');
    expect(item.latestSafeOrderDate).toBeUndefined();
    expect(item.urgency).toBe('deadline-unavailable');
    expect(item.diagnostics.join(' ')).toMatch(/deadline is unavailable/);
  });

  it('retains a valid quantity but names a missing supplier', () => {
    const fixture = sequentialFixture();
    fixture.materials[0]!.supplier = '';
    const item = assessWeek(fixture).materials[0]!;
    expect(item.recommendedOrderQuantity).toBe('60');
    expect(item.urgency).toBe('deadline-unavailable');
    expect(item.diagnostics).toContain('Cannot prepare a purchase option: a supplier is required for Puree.');
  });

  it('retains a valid deadline when only Planning Date urgency is invalid', () => {
    const fixture = sequentialFixture();
    fixture.planningDate = '2026-02-30';
    const item = assessWeek(fixture).materials[0]!;
    expect(item.recommendedOrderQuantity).toBe('60');
    expect(item.latestSafeOrderDate).toBe('2026-11-07');
    expect(item.urgency).toBe('deadline-unavailable');
    expect(item.diagnostics).toContain('Deadline urgency is unavailable: a valid Planning Date is required.');
  });

  it.each([
    ['2026-11-07', 'order-today'], ['2026-11-06', 'order-soon'],
    ['2026-10-31', 'order-soon'], ['2026-10-30', 'scheduled'], ['2026-11-08', 'overdue'],
  ] as const)('classifies the earliest deadline relative to Planning Date %s', (planningDate, urgency) => {
    const fixture = sequentialFixture();
    fixture.planningDate = planningDate;
    expect(assessWeek(fixture).materials[0]!.urgency).toBe(urgency);
  });

  it('preserves independent gross and inventory facts while suppressing an incomplete aggregate', () => {
    const fixture = sequentialFixture();
    fixture.materials[0]!.inventory = undefined;
    const item = assessWeek(fixture).materials[0]!;
    expect(item).toMatchObject({ urgency: 'calculation-blocked', bomQuantity: '0.15' });
    expect(item.rows[0]).toMatchObject({ productionQuantity: '400', grossNeed: '60' });
    expect(item.rows[0]!.netNeed).toBeUndefined();
    expect(item.recommendedOrderQuantity).toBeUndefined();
  });

  it('preserves gross need with an invalid date but does not guess the order of allocations', () => {
    const fixture = sequentialFixture();
    fixture.plans = [
      { id: 'bad', product: 'Yogurt', productionDate: '2026-02-30', quantity: '400', status: 'outstanding' },
      { id: 'good', product: 'Yogurt', productionDate: '2026-11-10', quantity: '200', status: 'outstanding' },
    ];
    const item = assessWeek(fixture).materials[0]!;
    expect(item.rows[0]).toMatchObject({ planId: 'bad', grossNeed: '60' });
    expect(item.rows[0]!.netNeed).toBeUndefined();
    expect(item.rows[1]).toMatchObject({ planId: 'good', grossNeed: '30' });
    expect(item.rows[1]!.availableQuantity).toBeUndefined();
    expect(item.rows[1]!.netNeed).toBeUndefined();
    expect(item.recommendedOrderQuantity).toBeUndefined();
  });

  it('keeps zero availability known after an invalid earlier row', () => {
    const fixture = sequentialFixture();
    fixture.materials[0]!.inventory = '0';
    fixture.plans[1]!.quantity = 'invalid';
    const item = assessWeek(fixture).materials[0]!;
    expect(item.rows[0]).toMatchObject({ availableQuantity: '0', allocatedQuantity: '0' });
    expect(item.rows[1]).toMatchObject({ grossNeed: '30', availableQuantity: '0', allocatedQuantity: '0', netNeed: '30' });
    expect(item.recommendedOrderQuantity).toBeUndefined();
  });

  it('returns ordered diagnostics without manufacturing blocked quantities', () => {
    const fixture = sequentialFixture();
    fixture.plans[0]!.quantity = '1.5';
    fixture.materials[0]!.bomQuantity = '0';
    fixture.materials[0]!.inventory = '-1';
    fixture.materials[0]!.supplier = '';
    const item = assessWeek(fixture).materials[0]!;
    expect(item.urgency).toBe('calculation-blocked');
    expect(item.rows[0]!.grossNeed).toBeUndefined();
    expect(item.diagnostics.join(' | ')).toContain('production quantity must be a whole number');
    expect(item.diagnostics.join(' | ')).toContain('BOM quantity must be positive');
    expect(item.diagnostics.join(' | ')).toContain('available inventory must be zero or greater');
  });

  it('keeps malformed dates and incompatible or out-of-range inputs visibly blocked', () => {
    const fixture = sequentialFixture();
    fixture.plans[0]!.productionDate = '2026-02-30';
    fixture.plans[0]!.quantity = '1000001';
    fixture.materials[0]!.bomUnit = 'cup';
    fixture.materials[0]!.inventory = '1000000000000.001';
    const item = assessWeek(fixture).materials[0]!;
    const blocked = item.rows.find((row) => row.planId === 'a');
    expect(blocked?.grossNeed).toBeUndefined();
    expect(item.diagnostics.join(' | ')).toContain('a valid production date and a positive production quantity');
    expect(item.diagnostics.join(' | ')).toContain('incompatible units');
    expect(item.diagnostics.join(' | ')).toContain('inventory exceeds the supported maximum');
  });

  it('reports an invalid selected ISO week instead of treating it as no demand', () => {
    const fixture = sequentialFixture();
    fixture.selectedIsoWeek = '2026-W54';
    expect(assessWeek(fixture)).toEqual({ materials: [], diagnostics: ['Cannot calculate: a valid ISO week is required.'] });
  });

  it('includes ISO Monday and Sunday but excludes the adjacent dates', () => {
    expect(isInIsoWeek('2026-11-09', '2026-W46')).toBe(true);
    expect(isInIsoWeek('2026-11-15', '2026-W46')).toBe(true);
    expect(isInIsoWeek('2026-11-08', '2026-W46')).toBe(false);
    expect(isInIsoWeek('2026-11-16', '2026-W46')).toBe(false);
  });

  it('returns unavailable when a deadline crosses the four-digit Gregorian date range', () => {
    expect(subtractCalendarDays('0001-01-02', 1)).toBe('0001-01-01');
    expect(subtractCalendarDays('0001-01-01', 1)).toBeUndefined();
    expect(subtractCalendarDays('0001-01-01', 800)).toBeUndefined();
    expect(subtractCalendarDays('9999-12-31', -1)).toBeUndefined();
  });

  it('keeps fractional material arithmetic exact and trims display zeros', () => {
    const fixture = sequentialFixture();
    fixture.plans = [{ id: 'fraction', product: 'Yogurt', productionDate: '2026-11-10', quantity: '1', status: 'outstanding' }];
    fixture.materials[0]!.bomQuantity = '0.333';
    fixture.materials[0]!.inventory = '0.1';
    const row = assessWeek(fixture).materials[0]!.rows[0]!;
    expect(row).toMatchObject({ grossNeed: '0.333', allocatedQuantity: '0.1', availableQuantity: '0.1', netNeed: '0.233' });
  });
});

it('recalculates the changed quantity and deadline across a calendar-year boundary', () => {
  const scenario = expectedScenario('scenario-plan-increase');
  scenario.selectedIsoWeek = '2026-W01';
  const plan = scenario.plans[0]!;
  plan.productionDate = '2025-12-29';
  const original = assessWeek(scenario).materials[0]!;
  expect(original).toMatchObject({ recommendedOrderQuantity: '45', latestSafeOrderDate: '2025-12-26' });
  plan.productionDate = '2026-01-04';
  plan.quantity = '2000';
  const revised = assessWeek(scenario).materials[0]!;
  expect(revised).toMatchObject({ recommendedOrderQuantity: '120', latestSafeOrderDate: '2026-01-01', rows: [{ grossNeed: '300', netNeed: '120' }] });
});


it('reports invalid date and fractional quantity together in contract order', () => {
  const input = sequentialFixture();
  input.plans[0]!.productionDate = 'bad';
  input.plans[0]!.quantity = '1.5';
  const details = assessWeek(input).materials[0]!.diagnosticDetails;
  expect(details.map((detail) => detail.code)).toEqual(['production-invalid', 'production-fractional']);
  expect(details.map((detail) => detail.rowId)).toEqual(['b', 'b']);
});

it('assigns diagnostic identities independently of misleading names', () => {
  const input = sequentialFixture();
  input.plans[0]!.product = 'inventory BOM quantity';
  input.plans[0]!.quantity = '1000001';
  input.materials[0]!.name = 'incompatible units lead time';
  input.materials[0]!.inventory = '-1';
  const details = assessWeek(input).materials[0]!.diagnosticDetails;
  expect(details.map((detail) => detail.code)).toEqual(['production-maximum', 'inventory-invalid']);
  expect(details[0]!.rowId).toBe('b');
});

it('blocks the aggregate recommendation and deadline when weekly gross overflows', () => {
  const input = sequentialFixture();
  input.plans = [
    { id: 'a', product: 'Yogurt', productionDate: '2026-11-10', quantity: '1000000', status: 'outstanding' },
    { id: 'b', product: 'Yogurt', productionDate: '2026-11-11', quantity: '1', status: 'outstanding' },
  ];
  input.materials[0]!.bomQuantity = '1000000';
  input.materials[0]!.inventory = '0';
  const item = assessWeek(input).materials[0]!;
  expect(item.urgency).toBe('calculation-blocked');
  expect(item.recommendedOrderQuantity).toBeUndefined();
  expect(item.latestSafeOrderDate).toBeUndefined();
  expect(item.diagnosticDetails.map((detail) => detail.code)).toEqual(['derived-maximum']);
});
