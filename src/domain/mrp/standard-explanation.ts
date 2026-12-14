import type { MaterialAssessment } from './types';
import { parseDateOnly } from './date-only';
import type { SupplierRisk } from '../supplier-history/risk';

export type StandardExplanation = { sentences: string[]; options: string[] };

const planOption = 'Change the production plan';
const stockOption = 'Verify usable inventory';
const orderOption = 'Order the recommended quantity by the displayed deadline';

/** Render only facts already validated by the assessment; this function has no effects. */
export function explainMaterial(week: string, material: MaterialAssessment, risk?: SupplierRisk, riskDiagnostic?: string): StandardExplanation {
  const quantity = (value: string) => `${value} ${material.unit}`;
  const sentences: string[] = [];
  const completeSequence = material.rows.every((row) => parseDateOnly(row.productionDate) && row.grossNeed !== undefined
    && row.availableQuantity !== undefined && row.allocatedQuantity !== undefined && row.netNeed !== undefined && row.inventoryAfter !== undefined);
  const sequence = material.rows.map((row) => {
    const facts = [row.grossNeed !== undefined && `gross need ${quantity(row.grossNeed)}`,
      row.availableQuantity !== undefined && `inventory before ${quantity(row.availableQuantity)}`,
      row.allocatedQuantity !== undefined && `covered ${quantity(row.allocatedQuantity)}`,
      row.netNeed !== undefined && `shortage ${quantity(row.netNeed)}`,
      row.inventoryAfter !== undefined && `inventory after ${quantity(row.inventoryAfter)}`].filter(Boolean);
    return facts.length ? `${row.product}${parseDateOnly(row.productionDate) ? ` on ${row.productionDate}` : ''}: ${facts.join(', ')}.` : undefined;
  }).filter((row): row is string => Boolean(row));
  const positive = material.recommendedOrderQuantity !== undefined;
  const complete = positive && material.totalGrossNeed !== undefined && material.onHandInventory !== undefined
    && material.supplier && material.latestSafeOrderDate && completeSequence;
  if (complete) {
    sentences.push(`For ${week}, ${material.material} has total gross need ${quantity(material.totalGrossNeed!)} and starting inventory ${quantity(material.onHandInventory!)}. Sequential consumption is: ${sequence.join(' ')} The weekly recommended quantity from ${material.supplier} is ${quantity(material.recommendedOrderQuantity!)}, and the earliest positive-shortage deadline is ${material.latestSafeOrderDate}.`);
  } else if (material.urgency === 'no-shortage' && material.totalGrossNeed !== undefined && material.onHandInventory !== undefined) {
    sentences.push(`${material.material} has gross need ${quantity(material.totalGrossNeed)} and usable inventory ${quantity(material.onHandInventory)}, so net need is ${quantity('0')} and no purchase is recommended.`);
    if (sequence.length) sentences.push(`Sequential consumption is: ${sequence.join(' ')}`);
  } else {
    const facts = [material.totalGrossNeed !== undefined && `total gross need ${quantity(material.totalGrossNeed)}`,
      material.onHandInventory !== undefined && `starting inventory ${quantity(material.onHandInventory)}`].filter(Boolean);
    if (facts.length) sentences.push(`For ${week}, ${material.material} has ${facts.join(' and ')}.`);
    if (sequence.length) sentences.push(`Sequential consumption is: ${sequence.join(' ')}`);
    for (const row of material.rows) {
      if (row.productionQuantity !== undefined) {
        sentences.push(`${row.product}${parseDateOnly(row.productionDate) ? ` on ${row.productionDate}` : ''} has planned quantity ${row.productionQuantity} cups.`);
      }
    }
    if (material.bomQuantity !== undefined) sentences.push(`BOM quantity per cup is ${quantity(material.bomQuantity)}.`);
    if (!positive && material.supplier) sentences.push(`Configured supplier: ${material.supplier}.`);
    if (positive) sentences.push(material.supplier
      ? `The application recommends ${quantity(material.recommendedOrderQuantity!)} of ${material.material} from ${material.supplier}.`
      : `The calculated shortage is ${quantity(material.recommendedOrderQuantity!)} of ${material.material}.`);
  }
  if (positive && material.latestSafeOrderDate) {
    if (material.urgency === 'order-today') sentences.push(`The latest safe order date is ${material.latestSafeOrderDate}: order today.`);
    else if (material.urgency === 'overdue') sentences.push(`The latest safe order date is ${material.latestSafeOrderDate}, which is overdue by ${material.overdueDays} calendar days.`);
    else if (material.urgency !== 'deadline-unavailable') sentences.push(`The latest safe order date is ${material.latestSafeOrderDate}: future.`);
    else if (!complete) sentences.push(`The latest safe order date is ${material.latestSafeOrderDate}.`);
    sentences.push('The fixed lead time is an estimate and does not confirm supplier availability.');
  }
  sentences.push(...material.diagnosticDetails.map((diagnostic) => {
    const row = diagnostic.rowId ? material.rows.find((candidate) => candidate.planId === diagnostic.rowId) : undefined;
    if (!row) return diagnostic.message;
    const date = parseDateOnly(row.productionDate) ? ` on ${row.productionDate}` : '';
    return `${row.product}${date} (row ${row.planId}): ${diagnostic.message}`;
  }));
  if (risk) {
    sentences.push(`${material.supplier} has ${risk.validCount} valid complete deliveries with average actual lead time ${risk.averageLeadTime} days, ${risk.lateCount} late deliveries, and a greatest recorded delay of ${risk.greatestDelay} calendar days. The risk is attached to ${risk.basis.product} on ${risk.basis.productionDate}. ${risk.code === 'repeat-delay-could-reach-or-miss' ? 'A repeat delay could reach or miss the production date.' : 'This is historical supplier risk and does not change the calculated quantity or deadline.'}`);
  }
  if (riskDiagnostic) sentences.push(riskDiagnostic);
  const options = risk && material.urgency !== 'deadline-unavailable' ? ['Contact the named supplier', 'Seek expedited or alternative supply', planOption, 'Accept the displayed supplier risk'] : positive && material.supplier
    ? material.latestSafeOrderDate && material.urgency !== 'deadline-unavailable' ? [orderOption, planOption, stockOption] : [planOption, stockOption]
    : [];
  return { sentences, options };
}
