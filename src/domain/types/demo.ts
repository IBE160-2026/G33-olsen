export const scenarioIds = [
  "scenario-plan-increase",
  "scenario-packaging-shortage",
  "scenario-delayed-delivery",
] as const;
export type ScenarioId = (typeof scenarioIds)[number];
export type Unit = "kg" | "cup" | "seal" | "lid";

export interface ProductionPlan {
  id: string;
  product: string;
  productionDate: string;
  quantity: string;
  status: "outstanding" | "completed";
}
export interface Material {
  id: string;
  name: string;
  unit: Unit;
  bomQuantity: string;
  inventory: string;
  supplier: string;
  leadTimeDays: number;
}
export interface Scenario {
  id: ScenarioId;
  name: string;
  planningDate: string;
  isoWeek: string;
  revision: number;
  plans: ProductionPlan[];
  materials: Material[];
}
export interface DeliveryRecord {
  id: string;
  supplier: string;
  material: string;
  orderSentDate: string;
  confirmedDeliveryDate: string;
  receiptId?: string;
  actualReceiptDate: string;
}
export interface PlanEditReceipt {
  commandId: string;
  scenarioId: ScenarioId;
  planId: string;
  committedRevision: number;
}

export interface PlanEditRecord {
  fingerprint: string;
  receipt: PlanEditReceipt;
}

export interface GoodsReceiptRecord {
  commandId: string;
  deliveryId: string;
  scenarioId: ScenarioId;
  epoch: string;
  expectedRevision: number;
  committedRevision: number;
  input: import("../mrp/receipt-preview").ReceiptInput;
  accepted: string;
  projected: string;
}

export const INITIAL_EPOCH = "initial";

export interface DemoRoot {
  version: 1;
  activeScenarioId: ScenarioId;
  scenarios: Record<ScenarioId, Scenario>;
  deliveryRecords: DeliveryRecord[];
  epoch?: string;
  planEdits?: PlanEditRecord[];
  goodsReceipts?: GoodsReceiptRecord[];
  completions?: CompletionRecord[];
  legacyCompletedRows?: { scenarioId: ScenarioId; planId: string }[];
}

export interface CompletionRecord {
  commandId: string;
  scenarioId: ScenarioId;
  epoch: string;
  isoWeek: string;
  expectedRevision: number;
  committedRevision: number;
  planId: string;
  product: string;
  quantity: string;
  productionDate: string;
  reviewed: import("../mrp/completion-preview").CompletionPreview;
  conflictProceed: boolean;
  materialSnapshot: {
    id: string;
    name: string;
    unit: Unit;
    bomQuantity: string;
  }[];
  impactRows: { id: string; product: string; productionDate: string }[];
}
