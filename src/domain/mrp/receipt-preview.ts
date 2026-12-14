import { parseDateOnly } from './date-only';
import { formatDecimal, MAX_MATERIAL_QUANTITY, parseDecimal } from './decimal';
import type { Scenario } from '../types/demo';

export interface ReceiptInput {
  receiptId: string; materialId: string; supplier: string; unit: string; total: string; rejected: string;
  receiptDate: string; orderDate: string; orderUnknown: boolean; confirmedDate: string;
}
export type ReceiptField = keyof ReceiptInput | 'scenario';
export interface ReceiptError { field: ReceiptField; message: string }
const quantityMessage = 'Cannot post receipt: valid quantities in the Material unit and supported range are required.';
const dateMessage = 'Cannot post receipt: valid receipt and Planning Dates are required.';
const deliveryMessage = 'Cannot post receipt: supplied delivery dates must be valid Gregorian dates.';
const sequenceMessage = 'Cannot post receipt: delivery dates conflict; correct them or mark Order Sent Date unknown.';

export function previewReceipt(scenario: Scenario | undefined, input: ReceiptInput) {
  const errors: ReceiptError[] = [];
  const add = (field: ReceiptField, message: string) => errors.push({ field, message });
  if (!scenario?.id) add('scenario', 'Cannot preview receipt: a valid scenario is required.');
  if (!input.receiptId.trim()) add('receiptId', 'Cannot preview receipt: receipt ID is required.');
  const material = scenario?.materials.find((item) => item.id === input.materialId);
  if (!material) add('materialId', 'Cannot preview receipt: select a valid Material.');
  if (!input.supplier.trim() || !material || input.supplier !== material.supplier) add('supplier', 'Cannot preview receipt: select a valid supplier for the Material.');
  if (!material || input.unit !== material.unit) add('unit', quantityMessage);
  const total = parseDecimal(input.total), rejected = parseDecimal(input.rejected), stock = parseDecimal(material?.inventory);
  if (!total || !total.gt(0) || total.gt(MAX_MATERIAL_QUANTITY)) add('total', quantityMessage);
  if (!rejected || rejected.lt(0) || (total && rejected.gt(total))) add('rejected', quantityMessage);
  if (!stock || stock.lt(0) || stock.gt(MAX_MATERIAL_QUANTITY)) add('materialId', quantityMessage);
  if (stock && total && rejected && total.gt(0) && rejected.gte(0) && rejected.lte(total) && stock.plus(total.minus(rejected)).gt(MAX_MATERIAL_QUANTITY)) add('total', quantityMessage);
  const receiptDate = parseDateOnly(input.receiptDate), planningDate = parseDateOnly(scenario?.planningDate);
  if (!receiptDate || !planningDate) add('receiptDate', dateMessage);
  else if (receiptDate > planningDate) add('receiptDate', 'Cannot post receipt: receipt date must not be after the scenario Planning Date.');
  const orderDate = input.orderUnknown ? undefined : parseDateOnly(input.orderDate);
  const confirmedDate = input.confirmedDate ? parseDateOnly(input.confirmedDate) : undefined;
  if (!input.orderUnknown && !input.orderDate) add('orderDate', 'Cannot post receipt: enter Order Sent Date or select Order Sent Date unknown.');
  else if (!input.orderUnknown && !orderDate) add('orderDate', deliveryMessage);
  if (input.confirmedDate && !confirmedDate) add('confirmedDate', deliveryMessage);
  if (orderDate && receiptDate && orderDate > receiptDate) add('orderDate', sequenceMessage);
  if (orderDate && confirmedDate && confirmedDate < orderDate) add('confirmedDate', sequenceMessage);
  if (errors.length || !material || !total || !rejected || !stock) return { errors };
  const accepted = total.minus(rejected);
  return { errors, preview: { receiptId: input.receiptId.trim(), material: material.name, supplier: input.supplier, unit: material.unit,
    total: formatDecimal(total), rejected: formatDecimal(rejected), accepted: formatDecimal(accepted), stock: formatDecimal(stock), projected: formatDecimal(stock.plus(accepted)),
    receiptDate: input.receiptDate, orderDate: input.orderUnknown ? undefined : input.orderDate, confirmedDate: input.confirmedDate || undefined,
    deliveryStatus: input.orderUnknown ? 'Incomplete delivery record' : 'Complete delivery record' } };
}
