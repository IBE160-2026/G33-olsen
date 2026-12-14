import Decimal from 'decimal.js';
import { calendarDayDifference, isInIsoWeek, isoWeekBounds, parseDateOnly, subtractCalendarDays } from './date-only';
import { formatDecimal, MAX_MATERIAL_QUANTITY, MAX_PRODUCTION_QUANTITY, parseDecimal } from './decimal';
import type { AssessmentDiagnostic, AssessmentInput, AssessmentMaterial, AssessmentPlan, MaterialAssessment, RowAssessment, Urgency, WeeklyAssessment } from './types';

import { invalidProductionMessage, wholeQuantityMessage, quantityLimitMessage } from './production-edit';


const diagnostic = (material: AssessmentMaterial, code: string, order: number, message: string, rowId?: string): AssessmentDiagnostic => ({
  code, order, material: material.name, fieldId: rowId ? `${material.id}:${rowId}:${code}` : `${material.id}:${code}`, message, rowId,
});

const sortedPlans = (plans: AssessmentPlan[], week: string): AssessmentPlan[] => plans
  .filter((plan) => plan.status === 'outstanding' && (!parseDateOnly(plan.productionDate) || isInIsoWeek(plan.productionDate, week)))
  .sort((left, right) => left.productionDate.localeCompare(right.productionDate)
    || left.product.localeCompare(right.product) || left.id.localeCompare(right.id));

const planDiagnostics = (plan: AssessmentPlan, material: AssessmentMaterial): AssessmentDiagnostic[] => {
  const amount = parseDecimal(plan.quantity);
  const result: AssessmentDiagnostic[] = [];
  if (!parseDateOnly(plan.productionDate) || !amount || amount.lte(0)) result.push(diagnostic(material, 'production-invalid', 0, invalidProductionMessage, plan.id));
  if (amount && amount.gt(0) && !amount.isInteger()) result.push(diagnostic(material, 'production-fractional', 1, wholeQuantityMessage, plan.id));
  if (amount && amount.gt(MAX_PRODUCTION_QUANTITY)) result.push(diagnostic(material, 'production-maximum', 2, quantityLimitMessage(plan.product), plan.id));
  return result;
};

const materialDiagnostics = (material: AssessmentMaterial): AssessmentDiagnostic[] => {
  const bom = parseDecimal(material.bomQuantity);
  const inventory = parseDecimal(material.inventory);
  const diagnostics: AssessmentDiagnostic[] = [];
  if (material.bomQuantity === undefined || material.bomQuantity.trim() === '') diagnostics.push(diagnostic(material, 'bom-missing', 5, `Cannot calculate: BOM quantity is missing for ${material.name}.`));
  else if (!bom || bom.lte(0)) diagnostics.push(diagnostic(material, 'bom-invalid', 3, `Cannot calculate: BOM quantity must be positive for ${material.name}.`));
  else if (bom.gt(MAX_PRODUCTION_QUANTITY)) diagnostics.push(diagnostic(material, 'bom-maximum', 2, `Cannot calculate: BOM quantity exceeds the supported maximum for ${material.name}.`));
  if (material.bomUnit !== undefined && material.bomUnit !== material.unit) diagnostics.push(diagnostic(material, 'units-incompatible', 4, `Cannot calculate: incompatible units for ${material.name}.`));
  if (!inventory || inventory.lt(0)) diagnostics.push(diagnostic(material, 'inventory-invalid', 6, `Cannot calculate: available inventory must be zero or greater for ${material.name}.`));
  else if (inventory.gt(MAX_MATERIAL_QUANTITY)) diagnostics.push(diagnostic(material, 'inventory-maximum', 2, `Cannot calculate: inventory exceeds the supported maximum for ${material.name}.`));
  return diagnostics;
};

const deadlineFacts = (material: AssessmentMaterial, productionDate: string, planningDate: string | undefined, rowId: string): { deadline?: string; urgency: Urgency; diagnostics: AssessmentDiagnostic[] } => {
  const diagnostics: AssessmentDiagnostic[] = [];
  const supplier = material.supplier?.trim();
  const leadValid = Number.isInteger(material.leadTimeDays) && material.leadTimeDays !== undefined && material.leadTimeDays >= 0;
  if (supplier && !leadValid) diagnostics.push(diagnostic(material, 'lead-time-invalid', 7, `Quantity can be calculated, but deadline is unavailable: lead time must be a whole number of days, zero or greater, for ${supplier} and ${material.name}.`));
  if (!parseDateOnly(planningDate)) diagnostics.push(diagnostic(material, 'planning-date-invalid', 8, 'Deadline urgency is unavailable: a valid Planning Date is required.'));
  if (!supplier) diagnostics.push(diagnostic(material, 'supplier-missing', 9, `Cannot prepare a purchase option: a supplier is required for ${material.name}.`));
  if (!supplier || !leadValid) return { urgency: 'deadline-unavailable', diagnostics };
  const deadline = subtractCalendarDays(productionDate, material.leadTimeDays!);
  if (!deadline) diagnostics.push(diagnostic(material, 'deadline-out-of-range', 7.5, `Quantity can be calculated, but deadline is unavailable: calculated date is outside the supported range for ${material.name}.`, rowId));
  if (!deadline || !parseDateOnly(planningDate)) return { deadline, urgency: 'deadline-unavailable', diagnostics };
  const difference = calendarDayDifference(planningDate!, deadline)!;
  if (difference === 0) return { deadline, urgency: 'order-today', diagnostics };
  if (difference > 0) return { deadline, urgency: 'overdue', diagnostics };
  return { deadline, urgency: difference >= -7 ? 'order-soon' : 'scheduled', diagnostics };
};

export const assessWeek = (input: AssessmentInput): WeeklyAssessment => {
  if (!isoWeekBounds(input.selectedIsoWeek)) return { materials: [], diagnostics: ['Cannot calculate: a valid ISO week is required.'] };
  const plans = sortedPlans(input.plans, input.selectedIsoWeek);
  const materials = input.materials.map((material): MaterialAssessment => {
    const diagnostics = materialDiagnostics(material);
    const bom = parseDecimal(material.bomQuantity);
    const inventory = parseDecimal(material.inventory);
    let allocated = new Decimal(0);
    let allocationKnown = !plans.some((plan) => !parseDateOnly(plan.productionDate)) || Boolean(inventory && inventory.isZero());
    const bomValid = Boolean(bom && bom.gt(0) && bom.lte(MAX_PRODUCTION_QUANTITY) && (material.bomUnit === undefined || material.bomUnit === material.unit));
    const inventoryValid = Boolean(inventory && inventory.gte(0) && inventory.lte(MAX_MATERIAL_QUANTITY));
    const deadlineCandidates: string[] = [];
    let deadlineUnavailable = false;
    let urgencyUnavailable = false;
    const rowDiagnosticDetails: AssessmentDiagnostic[] = [];
    const rows = plans.map((plan): RowAssessment => {
      const planErrors = planDiagnostics(plan, material);
      const rowDiagnostics = [...planErrors, ...diagnostics];
      const rowResult = (result: Omit<RowAssessment, 'diagnostics'>): RowAssessment => {
        rowDiagnosticDetails.push(...rowDiagnostics);
        return { ...result, diagnostics: rowDiagnostics.map((item) => item.message) };
      };
      const quantity = parseDecimal(plan.quantity);
      const base = { planId: plan.id, product: plan.product, productionDate: plan.productionDate,
        productionQuantity: quantity && quantity.gt(0) && quantity.isInteger() && quantity.lte(MAX_PRODUCTION_QUANTITY) ? formatDecimal(quantity) : undefined };
      const priorAvailable = inventoryValid && inventory && allocationKnown ? formatDecimal(Decimal.max(inventory.minus(allocated), 0)) : undefined;
      const gross = base.productionQuantity && quantity && bomValid && bom ? quantity.mul(bom) : undefined;
      if (!gross || gross.gt(MAX_MATERIAL_QUANTITY) || planErrors.length > 0) {
        allocationKnown = priorAvailable === '0';
        if (gross && gross.gt(MAX_MATERIAL_QUANTITY)) rowDiagnostics.push(diagnostic(material, 'derived-maximum', 2, `Cannot calculate: derived material quantity exceeds the supported maximum for ${material.name}.`, plan.id));
        return rowResult({ ...base, grossNeed: gross && gross.lte(MAX_MATERIAL_QUANTITY) ? formatDecimal(gross) : undefined, availableQuantity: priorAvailable, allocatedQuantity: priorAvailable === '0' ? '0' : undefined });
      }
      if (!inventoryValid || !inventory || !allocationKnown) {
        allocationKnown = false;
        return rowResult({ ...base, grossNeed: formatDecimal(gross) });
      }
      const available = Decimal.max(inventory.minus(allocated), 0);
      const covered = Decimal.min(gross, available);
      const net = Decimal.max(gross.minus(available), 0);
      allocated = allocated.plus(covered);
      if (net.gt(0)) {
        const deadline = deadlineFacts(material, plan.productionDate, input.planningDate, plan.id);
        rowDiagnostics.push(...deadline.diagnostics);
        if (deadline.deadline) deadlineCandidates.push(deadline.deadline);
        else deadlineUnavailable = true;
        if (deadline.urgency === 'deadline-unavailable' && deadline.deadline) urgencyUnavailable = true;
      }
      return rowResult({ ...base, grossNeed: formatDecimal(gross), allocatedQuantity: formatDecimal(covered), availableQuantity: formatDecimal(available), inventoryAfter: formatDecimal(available.minus(covered)), netNeed: formatDecimal(net) });
    });
    const totalGross = rows.every((row) => row.grossNeed !== undefined)
      ? rows.reduce((total, row) => total.plus(row.grossNeed!), new Decimal(0)) : undefined;
    const grossOverflow = totalGross !== undefined && totalGross.gt(MAX_MATERIAL_QUANTITY);
    if (grossOverflow) diagnostics.push(diagnostic(material, 'derived-maximum', 2, `Cannot calculate: derived material quantity exceeds the supported maximum for ${material.name}.`));
    const recommendation = rows.reduce((total, row) => total.plus(parseDecimal(row.netNeed) ?? 0), new Decimal(0));
    const positive = recommendation.gt(0);
    const latestSafeOrderDate = positive && !grossOverflow && rows.every((row) => row.netNeed !== undefined) && !deadlineUnavailable && deadlineCandidates.length > 0 ? deadlineCandidates.sort()[0] : undefined;
    const urgency: Urgency = diagnostics.length > 0 || rows.some((row) => row.netNeed === undefined) ? 'calculation-blocked'
      : !positive ? 'no-shortage'
        : deadlineUnavailable || urgencyUnavailable ? 'deadline-unavailable'
          : (() => {
              const difference = latestSafeOrderDate ? calendarDayDifference(input.planningDate!, latestSafeOrderDate) : undefined;
              return difference === 0 ? 'order-today' : difference !== undefined && difference > 0 ? 'overdue' : difference !== undefined && difference >= -7 ? 'order-soon' : 'scheduled';
            })();
    const overdueDays = urgency === 'overdue' && latestSafeOrderDate ? calendarDayDifference(input.planningDate!, latestSafeOrderDate) : undefined;
    const diagnosticDetails = [...diagnostics, ...rowDiagnosticDetails]
      .filter((item, index, all) => all.findIndex((other) => other.fieldId === item.fieldId) === index)
      .sort((a, b) => a.order - b.order || a.material.localeCompare(b.material) || a.fieldId.localeCompare(b.fieldId));
    return { materialId: material.id, material: material.name, unit: material.unit, rows, bomQuantity: bomValid && bom ? formatDecimal(bom) : undefined, onHandInventory: inventoryValid && inventory ? formatDecimal(inventory) : undefined, totalGrossNeed: totalGross && !grossOverflow ? formatDecimal(totalGross) : undefined, leadTimeDays: Number.isInteger(material.leadTimeDays) && material.leadTimeDays !== undefined && material.leadTimeDays >= 0 ? material.leadTimeDays : undefined, recommendedOrderQuantity: positive && urgency !== 'calculation-blocked' ? formatDecimal(recommendation) : undefined, supplier: material.supplier?.trim() || undefined, latestSafeOrderDate, overdueDays, urgency, diagnosticDetails, diagnostics: diagnosticDetails.map((item) => item.message) };
  });
  return { materials, diagnostics: materials.flatMap((material) => material.diagnosticDetails).sort((a, b) => a.order - b.order || a.material.localeCompare(b.material) || a.fieldId.localeCompare(b.fieldId)).map((item) => item.message) };
};
