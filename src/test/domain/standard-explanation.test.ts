import { describe, expect, it } from 'vitest';
import { assessWeek } from '../../domain/mrp/assess-week';
import { explainMaterial } from '../../domain/mrp/standard-explanation';
import { sequentialFixture } from '../fixtures/mrp-fixtures';

const options = ['Order the recommended quantity by the displayed deadline', 'Change the production plan', 'Verify usable inventory'];

describe('standard explanation', () => {
  it('renders exact weekly facts and ordered suggestions from exact decimal allocation', () => {
    const input = sequentialFixture();
    const item = assessWeek(input).materials[0]!;
    expect(item.totalGrossNeed).toBe('135');
    expect(item.rows.map((row) => row.inventoryAfter)).toEqual(['15', '0', '0']);
    const result = explainMaterial(input.selectedIsoWeek, item);
    expect(result.sentences[0]).toBe('For 2026-W46, Puree has total gross need 135 kg and starting inventory 75 kg. Sequential consumption is: Yogurt on 2026-11-10: gross need 60 kg, inventory before 75 kg, covered 60 kg, shortage 0 kg, inventory after 15 kg. Yogurt on 2026-11-10: gross need 30 kg, inventory before 15 kg, covered 15 kg, shortage 15 kg, inventory after 0 kg. Yogurt on 2026-11-12: gross need 45 kg, inventory before 0 kg, covered 0 kg, shortage 45 kg, inventory after 0 kg. The weekly recommended quantity from Berry AS is 60 kg, and the earliest positive-shortage deadline is 2026-11-07.');
    expect(result.sentences[1]).toBe('The latest safe order date is 2026-11-07: future.');
    expect(result.options).toEqual(options);
  });
  it.each([['2026-11-07', 'order today'], ['2026-11-09', 'overdue by 2 calendar days']])('describes deadline urgency for %s', (date, state) => {
    const input = sequentialFixture(); input.planningDate = date;
    const text = explainMaterial(input.selectedIsoWeek, assessWeek(input).materials[0]!).sentences.join(' ');
    expect(text).toContain(state);
    expect(text).toContain('does not confirm supplier availability');
  });
  it('renders zero net need without suggestions', () => {
    const input = sequentialFixture(); input.materials[0]!.inventory = '200';
    const explanation = explainMaterial(input.selectedIsoWeek, assessWeek(input).materials[0]!);
    expect(explanation.sentences[0]).toBe('Puree has gross need 135 kg and usable inventory 200 kg, so net need is 0 kg and no purchase is recommended.');
    expect(explanation.options).toEqual([]);
  });
  it.each(['lead', 'planning'] as const)('keeps valid facts and partial options for invalid %s', (field) => {
    const input = sequentialFixture();
    if (field === 'lead') input.materials[0]!.leadTimeDays = -1; else input.planningDate = 'bad';
    const explanation = explainMaterial(input.selectedIsoWeek, assessWeek(input).materials[0]!);
    expect(explanation.sentences.join(' ')).toContain('60 kg');
    expect(explanation.sentences.join(' ')).toContain(field === 'lead' ? 'lead time must' : 'Deadline urgency is unavailable');
    expect(explanation.options).toEqual(options.slice(1));
    expect(explanation.sentences.join(' ')).not.toContain(field === 'lead' ? '2026-11-07' : ': future');
  });
  it('retains the shortage and diagnostic with no supplier or options', () => {
    const input = sequentialFixture(); input.materials[0]!.supplier = '';
    const result = explainMaterial(input.selectedIsoWeek, assessWeek(input).materials[0]!);
    expect(result.sentences.join(' ')).toContain('The calculated shortage is 60 kg of Puree.');
    expect(result.sentences).toContain('Cannot prepare a purchase option: a supplier is required for Puree.');
    expect(result.options).toEqual([]);
  });
  it('orders all distinct row and material failures and retains independent facts', () => {
    const input = sequentialFixture();
    input.plans[0]!.quantity = '1.5'; input.plans[1]!.quantity = '2.5';
    input.materials[0]!.bomQuantity = '0'; input.materials[0]!.inventory = '-1';
    const item = assessWeek(input).materials[0]!;
    expect(item.diagnosticDetails.map((d) => d.code)).toEqual(['production-fractional', 'production-fractional', 'bom-invalid', 'inventory-invalid']);
    const result = explainMaterial(input.selectedIsoWeek, item);
    expect(result.options).toEqual([]);
    expect(result.sentences.slice(-4)).toEqual([
      'Yogurt on 2026-11-10 (row a): Cannot calculate: production quantity must be a whole number of cups.',
      'Yogurt on 2026-11-10 (row b): Cannot calculate: production quantity must be a whole number of cups.',
      'Cannot calculate: BOM quantity must be positive for Puree.',
      'Cannot calculate: available inventory must be zero or greater for Puree.',
    ]);
    expect(result.sentences.join(' ')).not.toContain('no purchase is recommended');
  });
  it('does not report a maximum error solely for an invalid production date', () => {
    const input = sequentialFixture(); input.plans[0]!.productionDate = 'invalid';
    const item = assessWeek(input).materials[0]!;
    expect(item.diagnostics.join(' ')).not.toContain('exceeds the supported maximum');
    expect(item.rows.find((row) => row.planId === 'b')?.grossNeed).toBe('30');
  });
  it('identifies an invalid-date row without repeating its unvalidated date', () => {
    const input = sequentialFixture();
    input.plans[0]!.productionDate = 'not-a-date';
    input.plans[0]!.quantity = '1.5';
    const result = explainMaterial(input.selectedIsoWeek, assessWeek(input).materials[0]!);
    expect(result.sentences.slice(-2)).toEqual([
      'Yogurt (row b): Cannot calculate: a valid production date and a positive production quantity are required.',
      'Yogurt (row b): Cannot calculate: production quantity must be a whole number of cups.',
    ]);
    expect(result.sentences.join(' ')).not.toContain('not-a-date');
  });
  it('retains both lead time and Planning Date diagnostics', () => {
    const input = sequentialFixture(); input.materials[0]!.leadTimeDays = -1; input.planningDate = 'bad';
    expect(assessWeek(input).materials[0]!.diagnosticDetails.map((d) => d.code)).toEqual(['lead-time-invalid', 'planning-date-invalid']);
  });
});
