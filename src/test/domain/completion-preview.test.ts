import { describe, expect, it } from 'vitest';
import { previewCompletion } from '../../domain/mrp/completion-preview';
import type { AssessmentInput } from '../../domain/mrp/types';

const fixture = (): AssessmentInput => ({ selectedIsoWeek: '2026-W46', planningDate: '', plans: [
  { id: 'earlier', product: 'Yogurt', productionDate: '2026-11-10', quantity: '800', status: 'outstanding' },
  { id: 'selected', product: 'Yogurt', productionDate: '2026-11-12', quantity: '500', status: 'outstanding' },
], materials: [{ id: 'cup', name: 'Cup', unit: 'cup', bomUnit: 'cup', bomQuantity: '1', inventory: '1000' }, { id: 'puree', name: 'Puree', unit: 'kg', bomUnit: 'kg', bomQuantity: '0.15', inventory: '1000' }] });

describe('production completion preview', () => {
  it('reports only the incremental loss on earlier allocations without mutating input', () => {
    const input = fixture(); const original = structuredClone(input);
    const result = previewCompletion(input, 'selected');
    expect(result.materials[0]).toMatchObject({ consumption: '500', stock: '1000', projected: '500' });
    expect(result.materials[1]).toMatchObject({ consumption: '75', projected: '925' });
    expect(result.impacts).toEqual([{ material: 'Cup', unit: 'cup', rowId: 'earlier', product: 'Yogurt', date: '2026-11-10', before: '800', after: '500', additionalShortage: '300' }]);
    expect(input).toEqual(original);
  });
  it('lists every physical shortage and blocks the proposal', () => {
    const input = fixture(); input.materials[0].inventory = '400'; input.materials[1].inventory = '50';
    const result = previewCompletion(input, 'selected');
    expect(result.blocked).toBe(true); expect(result.materials.map((m) => m.shortage)).toEqual(['100', '25']);
  });
  it('does not report an existing shortage as a new loss', () => {
    const input = fixture(); input.plans[0].quantity = '1200';
    expect(previewCompletion(input, 'selected').impacts[0]).toMatchObject({ before: '1000', after: '500', additionalShortage: '500' });
  });
  it('reports unavailable impact when a relevant row is invalid', () => {
    const input = fixture(); input.plans[0].quantity = 'bad';
    expect(previewCompletion(input, 'selected').impactAvailable).toBe(false);
  });
  it('blocks incompatible units and invalid selected rows', () => {
    const input = fixture(); input.materials[0].bomUnit = 'kg'; input.plans[1].status = 'completed';
    expect(previewCompletion(input, 'selected')).toMatchObject({ blocked: true, impactAvailable: false });
  });
  it('reports incremental coverage loss across multiple earlier rows and materials in allocation order', () => {
    const input = fixture();
    input.plans[0].quantity = '600';
    input.plans.splice(1, 0, { id: 'middle', product: 'Yogurt', productionDate: '2026-11-11', quantity: '600', status: 'outstanding' });
    input.materials[1].bomQuantity = '1'; input.materials[1].inventory = '1000';
    expect(previewCompletion(input, 'selected').impacts.map((impact) => [impact.material, impact.rowId, impact.before, impact.after, impact.additionalShortage])).toEqual([
      ['Cup', 'earlier', '600', '500', '100'], ['Cup', 'middle', '400', '0', '400'],
      ['Puree', 'earlier', '600', '500', '100'], ['Puree', 'middle', '400', '0', '400'],
    ]);
  });
  it('rejects invalid identity, week, BOM, unit and stock without inventing facts', () => {
    const input = fixture(); input.plans[1].productionDate = '2026-11-16'; input.materials[0].bomQuantity = '0'; input.materials[1].inventory = '-1';
    const result = previewCompletion(input, 'selected');
    expect(result.blocked).toBe(true); expect(result.impactAvailable).toBe(false);
    expect(result.errors).toContain('A valid production date within the selected ISO week is required.');
    expect(result.materials[0].consumption).toBeUndefined(); expect(result.materials[1].stock).toBeUndefined();
    expect(previewCompletion(input, 'missing').blocked).toBe(true);
  });
  it('does not use supplier, lead time or Planning Date as consumption inputs', () => {
    const input = fixture(); input.materials[0].supplier = ''; input.materials[0].leadTimeDays = -1; input.planningDate = 'invalid';
    expect(previewCompletion(input, 'selected')).toMatchObject({ blocked: false, impactAvailable: true });
  });
  it('suppresses selection-derived figures for completed, duplicate and out-of-week selections', () => {
    for (const invalidate of [
      (input: AssessmentInput) => { input.plans[1].status = 'completed'; },
      (input: AssessmentInput) => { input.plans.push({ ...input.plans[1] }); },
      (input: AssessmentInput) => { input.plans[1].productionDate = '2026-11-16'; },
    ]) {
      const input = fixture(); invalidate(input);
      const result = previewCompletion(input, 'selected');
      expect(result.blocked).toBe(true);
      for (const material of result.materials) { expect(material.consumption).toBeUndefined(); expect(material.projected).toBeUndefined(); }
    }
  });
  it('marks impact unavailable for a whitespace-only product on another row', () => {
    const input = fixture(); input.plans[0].product = '   ';
    expect(previewCompletion(input, 'selected').impactAvailable).toBe(false);
  });
  it('reports no conflict with sufficient stock and no other row', () => {
    const input = fixture(); input.plans.shift();
    expect(previewCompletion(input, 'selected')).toMatchObject({ blocked: false, impactAvailable: true, impacts: [] });
  });
});
