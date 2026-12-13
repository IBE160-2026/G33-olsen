export type AssessmentPlan = {
  id: string;
  product: string;
  productionDate: string;
  quantity: string;
  status: 'outstanding' | 'completed';
};

export type AssessmentMaterial = {
  id: string;
  name: string;
  unit: string;
  bomUnit?: string;
  bomQuantity: string | undefined;
  inventory: string | undefined;
  supplier?: string;
  leadTimeDays?: number;
};

export type AssessmentInput = {
  selectedIsoWeek: string;
  planningDate: string | undefined;
  plans: AssessmentPlan[];
  materials: AssessmentMaterial[];
};

export type Urgency = 'order-today' | 'overdue' | 'order-soon' | 'scheduled' | 'deadline-unavailable' | 'calculation-blocked' | 'no-shortage';

export type RowAssessment = {
  planId: string;
  product: string;
  productionDate: string;
  productionQuantity?: string;
  grossNeed?: string;
  allocatedQuantity?: string;
  availableQuantity?: string;
  netNeed?: string;
  diagnostics: string[];
};

export type MaterialAssessment = {
  materialId: string;
  material: string;
  unit: string;
  rows: RowAssessment[];
  bomQuantity?: string;
  onHandInventory?: string;
  leadTimeDays?: number;
  recommendedOrderQuantity?: string;
  supplier?: string;
  latestSafeOrderDate?: string;
  overdueDays?: number;
  urgency: Urgency;
  diagnostics: string[];
};

export type WeeklyAssessment = { materials: MaterialAssessment[]; diagnostics: string[] };
