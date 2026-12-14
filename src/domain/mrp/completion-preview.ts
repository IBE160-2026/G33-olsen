import Decimal from 'decimal.js';
import { assessWeek } from './assess-week';
import { isInIsoWeek, isoWeekBounds, parseDateOnly } from './date-only';
import { formatDecimal, MAX_MATERIAL_QUANTITY, MAX_PRODUCTION_QUANTITY, parseDecimal } from './decimal';
import { productionQuantity } from './production-edit';
import type { AssessmentInput } from './types';

export type CompletionMaterial = { id: string; name: string; unit: string; consumption?: string; stock?: string; projected?: string; shortage?: string; errors: string[] };
export type AllocationImpact = { material: string; unit: string; rowId: string; product: string; date: string; before: string; after: string; additionalShortage: string };
export type CompletionPreview = { errors: string[]; materials: CompletionMaterial[]; impacts: AllocationImpact[]; impactAvailable: boolean; blocked: boolean };

/** Pure, hypothetical calculation. No supplier, deadline or planning-date facts participate. */
export function previewCompletion(input: AssessmentInput, planId: string): CompletionPreview {
  const errors: string[] = [];
  const matches = input.plans.filter((plan) => plan.id === planId);
  const plan = matches[0];
  if (!planId || matches.length !== 1 || !plan || !plan.product?.trim() || plan.status !== 'outstanding') errors.push('An identifiable Outstanding production row is required.');
  if (!isoWeekBounds(input.selectedIsoWeek) || !plan || !parseDateOnly(plan.productionDate) || !isInIsoWeek(plan.productionDate, input.selectedIsoWeek)) errors.push('A valid production date within the selected ISO week is required.');
  const quantity = plan && productionQuantity(plan.quantity);
  if (!quantity || !('quantity' in quantity)) errors.push('A valid whole production quantity within the supported range is required.');
  if (!input.materials.length) errors.push('A valid bill of materials is required.');
  if (new Set(input.materials.map((m) => m.id)).size !== input.materials.length || input.materials.some((m) => !m.id || !m.name)) errors.push('Material identities must be valid and unique.');
  const validSelection = errors.length === 0;
  const materials = input.materials.map((material): CompletionMaterial => {
    const problems: string[] = [];
    const bom = parseDecimal(material.bomQuantity);
    const stock = parseDecimal(material.inventory);
    if (!bom || bom.lte(0) || bom.gt(MAX_PRODUCTION_QUANTITY)) problems.push(`A valid BOM quantity is required for ${material.name}.`);
    if (!['kg', 'cup', 'seal', 'lid'].includes(material.unit) || (material.bomUnit !== undefined && material.bomUnit !== material.unit)) problems.push(`Compatible canonical units are required for ${material.name}.`);
    if (!stock || stock.lt(0) || stock.gt(MAX_MATERIAL_QUANTITY)) problems.push(`Valid physical stock is required for ${material.name}.`);
    const consumption = validSelection && bom && bom.gt(0) && bom.lte(MAX_PRODUCTION_QUANTITY) && quantity && 'quantity' in quantity ? bom.mul(quantity.quantity) : undefined;
    if (consumption && consumption.gt(MAX_MATERIAL_QUANTITY)) problems.push(`Consumption exceeds the supported maximum for ${material.name}.`);
    const validConsumption = consumption && consumption.lte(MAX_MATERIAL_QUANTITY) && problems.every((p) => !p.includes('units')) ? consumption : undefined;
    const validStock = stock && stock.gte(0) && stock.lte(MAX_MATERIAL_QUANTITY) ? stock : undefined;
    const projected = validConsumption && validStock ? validStock.minus(validConsumption) : undefined;
    return { id: material.id, name: material.name, unit: material.unit, consumption: validConsumption ? formatDecimal(validConsumption) : undefined, stock: validStock ? formatDecimal(validStock) : undefined, projected: projected ? formatDecimal(projected) : undefined, shortage: projected && projected.lt(0) ? formatDecimal(projected.neg()) : undefined, errors: problems };
  });
  const blocked = errors.length > 0 || materials.some((m) => m.errors.length > 0 || m.shortage !== undefined);
  const impacts: AllocationImpact[] = [];
  let impactAvailable = !blocked && !input.plans.some((p) => p.status === 'outstanding' && (!parseDateOnly(p.productionDate) || !p.id || !p.product?.trim() || (isInIsoWeek(p.productionDate, input.selectedIsoWeek) && !('quantity' in productionQuantity(p.quantity))) || input.plans.filter((other) => other.id === p.id).length !== 1));
  if (impactAvailable) {
    const before = assessWeek(input);
    const after = assessWeek({ ...input, plans: input.plans.filter((p) => p.id !== planId), materials: input.materials.map((m) => ({ ...m, inventory: materials.find((item) => item.id === m.id)!.projected! })) });
    for (const material of before.materials) {
      const next = after.materials.find((m) => m.materialId === material.materialId)!;
      for (const row of material.rows.filter((r) => r.planId !== planId)) {
        const newRow = next.rows.find((r) => r.planId === row.planId);
        if (row.allocatedQuantity === undefined || newRow?.allocatedQuantity === undefined || input.plans.filter((p) => p.id === row.planId).length !== 1) { impactAvailable = false; continue; }
        const loss = new Decimal(row.allocatedQuantity).minus(newRow.allocatedQuantity);
        if (loss.gt(0)) impacts.push({ material: material.material, unit: material.unit, rowId: row.planId, product: row.product, date: row.productionDate, before: row.allocatedQuantity, after: newRow.allocatedQuantity, additionalShortage: formatDecimal(loss) });
      }
    }
  }
  return { errors, materials, impacts, impactAvailable, blocked };
}
