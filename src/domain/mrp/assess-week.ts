import Decimal from 'decimal.js';
import { calendarDayDifference, isInIsoWeek, isoWeekBounds, parseDateOnly, subtractCalendarDays } from './date-only';
import { formatDecimal, MAX_MATERIAL_QUANTITY, MAX_PRODUCTION_QUANTITY, parseDecimal } from './decimal';
import type { AssessmentInput, AssessmentMaterial, AssessmentPlan, MaterialAssessment, RowAssessment, Urgency, WeeklyAssessment } from './types';

const productionMessage = 'Cannot calculate: a valid production date and a positive production quantity are required.';

const sortedPlans = (plans: AssessmentPlan[], week: string): AssessmentPlan[] => plans
  .filter((plan) => plan.status === 'outstanding' && (!parseDateOnly(plan.productionDate) || isInIsoWeek(plan.productionDate, week)))
  .sort((left, right) => left.productionDate.localeCompare(right.productionDate)
    || left.product.localeCompare(right.product) || left.id.localeCompare(right.id));

const planDiagnostics = (plan: AssessmentPlan): string[] => {
  const amount = parseDecimal(plan.quantity);
  if (!parseDateOnly(plan.productionDate) || !amount || amount.lte(0)) return [productionMessage];
  if (!amount.isInteger()) return ['Cannot calculate: production quantity must be a whole number of cups.'];
  if (amount.gt(MAX_PRODUCTION_QUANTITY)) return [`Cannot calculate: production quantity exceeds the supported maximum for ${plan.product}.`];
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
  return { deadline, urgency: 'scheduled', diagnostics: [] };
};

export const assessWeek = (input: AssessmentInput): WeeklyAssessment => {
  if (!isoWeekBounds(input.selectedIsoWeek)) return { materials: [], diagnostics: ['Cannot calculate: a valid ISO week is required.'] };
  const plans = sortedPlans(input.plans, input.selectedIsoWeek);
  const materials = input.materials.map((material): MaterialAssessment => {
    const diagnostics = materialDiagnostics(material);
    const bom = parseDecimal(material.bomQuantity);
    const inventory = parseDecimal(material.inventory);
    let allocated = new Decimal(0);
    const deadlineCandidates: string[] = [];
    let deadlineUnavailable = false;
    let urgencyUnavailable = false;
    const rows = plans.map((plan): RowAssessment => {
      const rowDiagnostics = [...planDiagnostics(plan), ...diagnostics];
      if (rowDiagnostics.length > 0 || !bom || !inventory) return { planId: plan.id, product: plan.product, productionDate: plan.productionDate, diagnostics: rowDiagnostics };
      const quantity = parseDecimal(plan.quantity)!;
      const gross = quantity.mul(bom);
      if (gross.gt(MAX_MATERIAL_QUANTITY)) return { planId: plan.id, product: plan.product, productionDate: plan.productionDate, diagnostics: [`Cannot calculate: derived material quantity exceeds the supported maximum for ${material.name}.`] };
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
      return { planId: plan.id, product: plan.product, productionDate: plan.productionDate, grossNeed: formatDecimal(gross), allocatedQuantity: formatDecimal(covered), availableQuantity: formatDecimal(available), netNeed: formatDecimal(net), diagnostics: rowDiagnostics };
    });
    const recommendation = rows.reduce((total, row) => total.plus(parseDecimal(row.netNeed) ?? 0), new Decimal(0));
    const positive = recommendation.gt(0);
    const latestSafeOrderDate = positive && !deadlineUnavailable && deadlineCandidates.length > 0 ? deadlineCandidates.sort()[0] : undefined;
    const urgency: Urgency = diagnostics.length > 0 || rows.some((row) => row.grossNeed === undefined) ? 'calculation-blocked'
      : !positive ? 'no-shortage'
        : deadlineUnavailable || urgencyUnavailable ? 'deadline-unavailable'
          : (() => {
              const difference = latestSafeOrderDate ? calendarDayDifference(input.planningDate!, latestSafeOrderDate) : undefined;
              return difference === 0 ? 'order-today' : difference !== undefined && difference > 0 ? 'overdue' : 'scheduled';
            })();
    const overdueDays = urgency === 'overdue' && latestSafeOrderDate ? calendarDayDifference(input.planningDate!, latestSafeOrderDate) : undefined;
    return { materialId: material.id, material: material.name, unit: material.unit, rows, recommendedOrderQuantity: positive ? formatDecimal(recommendation) : undefined, supplier: material.supplier, latestSafeOrderDate, overdueDays, urgency, diagnostics: [...diagnostics, ...rows.flatMap((row) => row.diagnostics)] };
  });
  return { materials, diagnostics: materials.flatMap((material) => material.diagnostics) };
};
