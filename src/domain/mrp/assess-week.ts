import Decimal from 'decimal.js';
import { calendarDayDifference, isInIsoWeek, isoWeekBounds, parseDateOnly, subtractCalendarDays } from './date-only';
import { formatDecimal, MAX_MATERIAL_QUANTITY, MAX_PRODUCTION_QUANTITY, parseDecimal } from './decimal';
import type { AssessmentInput, AssessmentMaterial, AssessmentPlan, MaterialAssessment, RowAssessment, Urgency, WeeklyAssessment } from './types';

import { invalidProductionMessage, wholeQuantityMessage, quantityLimitMessage } from './production-edit';

const sortedPlans = (plans: AssessmentPlan[], week: string): AssessmentPlan[] => plans
  .filter((plan) => plan.status === 'outstanding' && (!parseDateOnly(plan.productionDate) || isInIsoWeek(plan.productionDate, week)))
  .sort((left, right) => left.productionDate.localeCompare(right.productionDate)
    || left.product.localeCompare(right.product) || left.id.localeCompare(right.id));

const planDiagnostics = (plan: AssessmentPlan): string[] => {
  const amount = parseDecimal(plan.quantity);
  if (!parseDateOnly(plan.productionDate) || !amount || amount.lte(0)) return [invalidProductionMessage];
  if (!amount.isInteger()) return [wholeQuantityMessage];
  if (amount.gt(MAX_PRODUCTION_QUANTITY)) return [quantityLimitMessage(plan.product)];
  return [];
};

const materialDiagnostics = (material: AssessmentMaterial): string[] => {
  const bom = parseDecimal(material.bomQuantity);
  const inventory = parseDecimal(material.inventory);
  const diagnostics: string[] = [];
  if (material.bomQuantity === undefined || material.bomQuantity.trim() === '') diagnostics.push(`Cannot calculate: BOM quantity is missing for ${material.name}.`);
  else if (!bom || bom.lte(0)) diagnostics.push(`Cannot calculate: BOM quantity must be positive for ${material.name}.`);
  else if (bom.gt(MAX_PRODUCTION_QUANTITY)) diagnostics.push(`Cannot calculate: BOM quantity exceeds the supported maximum for ${material.name}.`);
  if (material.bomUnit !== undefined && material.bomUnit !== material.unit) diagnostics.push(`Cannot calculate: incompatible units for ${material.name}.`);
  if (!inventory || inventory.lt(0)) diagnostics.push(`Cannot calculate: available inventory must be zero or greater for ${material.name}.`);
  else if (inventory.gt(MAX_MATERIAL_QUANTITY)) diagnostics.push(`Cannot calculate: inventory exceeds the supported maximum for ${material.name}.`);
  return diagnostics;
};

const deadlineFacts = (material: AssessmentMaterial, productionDate: string, planningDate: string | undefined): { deadline?: string; urgency: Urgency; diagnostics: string[] } => {
  if (!material.supplier) return { urgency: 'deadline-unavailable', diagnostics: [`Cannot prepare a purchase option: a supplier is required for ${material.name}.`] };
  if (!Number.isInteger(material.leadTimeDays) || material.leadTimeDays === undefined || material.leadTimeDays < 0) {
    return { urgency: 'deadline-unavailable', diagnostics: [`Quantity can be calculated, but deadline is unavailable: lead time must be a whole number of days, zero or greater, for ${material.supplier} and ${material.name}.`] };
  }
  const deadline = subtractCalendarDays(productionDate, material.leadTimeDays);
  if (!deadline) return { urgency: 'deadline-unavailable', diagnostics: [] };
  if (!parseDateOnly(planningDate)) return { deadline, urgency: 'deadline-unavailable', diagnostics: ['Deadline urgency is unavailable: a valid Planning Date is required.'] };
  const difference = calendarDayDifference(planningDate!, deadline)!;
  if (difference === 0) return { deadline, urgency: 'order-today', diagnostics: [] };
  if (difference > 0) return { deadline, urgency: 'overdue', diagnostics: [] };
  return { deadline, urgency: difference >= -7 ? 'order-soon' : 'scheduled', diagnostics: [] };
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
    const rows = plans.map((plan): RowAssessment => {
      const planErrors = planDiagnostics(plan);
      const rowDiagnostics = [...planErrors, ...diagnostics];
      const quantity = parseDecimal(plan.quantity);
      const base = { planId: plan.id, product: plan.product, productionDate: plan.productionDate,
        productionQuantity: quantity && quantity.gt(0) && quantity.isInteger() && quantity.lte(MAX_PRODUCTION_QUANTITY) ? formatDecimal(quantity) : undefined };
      const priorAvailable = inventoryValid && inventory && allocationKnown ? formatDecimal(Decimal.max(inventory.minus(allocated), 0)) : undefined;
      const gross = base.productionQuantity && quantity && bomValid && bom ? quantity.mul(bom) : undefined;
      if (!gross || gross.gt(MAX_MATERIAL_QUANTITY) || planErrors.length > 0) {
        allocationKnown = priorAvailable === '0';
        if (gross) rowDiagnostics.push(`Cannot calculate: derived material quantity exceeds the supported maximum for ${material.name}.`);
        return { ...base, grossNeed: gross && gross.lte(MAX_MATERIAL_QUANTITY) ? formatDecimal(gross) : undefined, availableQuantity: priorAvailable, allocatedQuantity: priorAvailable === '0' ? '0' : undefined, diagnostics: rowDiagnostics };
      }
      if (!inventoryValid || !inventory || !allocationKnown) {
        allocationKnown = false;
        return { ...base, grossNeed: formatDecimal(gross), diagnostics: rowDiagnostics };
      }
      const available = Decimal.max(inventory.minus(allocated), 0);
      const covered = Decimal.min(gross, available);
      const net = Decimal.max(gross.minus(available), 0);
      allocated = allocated.plus(covered);
      if (net.gt(0)) {
        const deadline = deadlineFacts(material, plan.productionDate, input.planningDate);
        rowDiagnostics.push(...deadline.diagnostics);
        if (deadline.deadline) deadlineCandidates.push(deadline.deadline);
        else deadlineUnavailable = true;
        if (deadline.urgency === 'deadline-unavailable' && deadline.deadline) urgencyUnavailable = true;
      }
      return { ...base, grossNeed: formatDecimal(gross), allocatedQuantity: formatDecimal(covered), availableQuantity: formatDecimal(available), netNeed: formatDecimal(net), diagnostics: rowDiagnostics };
    });
    const recommendation = rows.reduce((total, row) => total.plus(parseDecimal(row.netNeed) ?? 0), new Decimal(0));
    const positive = recommendation.gt(0);
    const latestSafeOrderDate = positive && rows.every((row) => row.netNeed !== undefined) && !deadlineUnavailable && deadlineCandidates.length > 0 ? deadlineCandidates.sort()[0] : undefined;
    const urgency: Urgency = diagnostics.length > 0 || rows.some((row) => row.netNeed === undefined) ? 'calculation-blocked'
      : !positive ? 'no-shortage'
        : deadlineUnavailable || urgencyUnavailable ? 'deadline-unavailable'
          : (() => {
              const difference = latestSafeOrderDate ? calendarDayDifference(input.planningDate!, latestSafeOrderDate) : undefined;
              return difference === 0 ? 'order-today' : difference !== undefined && difference > 0 ? 'overdue' : difference !== undefined && difference >= -7 ? 'order-soon' : 'scheduled';
            })();
    const overdueDays = urgency === 'overdue' && latestSafeOrderDate ? calendarDayDifference(input.planningDate!, latestSafeOrderDate) : undefined;
    return { materialId: material.id, material: material.name, unit: material.unit, rows, bomQuantity: bomValid && bom ? formatDecimal(bom) : undefined, onHandInventory: inventoryValid && inventory ? formatDecimal(inventory) : undefined, leadTimeDays: Number.isInteger(material.leadTimeDays) && material.leadTimeDays !== undefined && material.leadTimeDays >= 0 ? material.leadTimeDays : undefined, recommendedOrderQuantity: positive && urgency !== 'calculation-blocked' ? formatDecimal(recommendation) : undefined, supplier: material.supplier, latestSafeOrderDate, overdueDays, urgency, diagnostics: [...diagnostics, ...rows.flatMap((row) => row.diagnostics)] };
  });
  return { materials, diagnostics: materials.flatMap((material) => material.diagnostics) };
};
