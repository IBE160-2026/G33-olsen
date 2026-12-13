import { isInIsoWeek, parseDateOnly } from './date-only';
import { MAX_PRODUCTION_QUANTITY } from './decimal';

export const invalidProductionMessage = 'Cannot calculate: a valid production date and a positive production quantity are required.';
export const wholeQuantityMessage = 'Cannot calculate: production quantity must be a whole number of cups.';
export const quantityLimitMessage = (product: string) => `Cannot calculate: production quantity exceeds the supported maximum for ${product}.`;

type QuantityCode = 'invalid-quantity' | 'whole-quantity-required' | 'quantity-too-large';
export type PlanFieldError =
  | { field: 'quantity'; code: QuantityCode; message: string }
  | { field: 'productionDate'; code: 'invalid-date' | 'outside-week'; message: string };

const maximum = MAX_PRODUCTION_QUANTITY.toFixed();

export function productionQuantity(input: string): { quantity: string } | { code: QuantityCode } {
  const text = typeof input === 'string' ? input.trim() : '';
  if (/^(?:[0-9]+\.[0-9]*|\.[0-9]+)$/.test(text)) return { code: 'whole-quantity-required' };
  if (!/^[0-9]+$/.test(text)) return { code: 'invalid-quantity' };
  const quantity = text.replace(/^0+/, '');
  if (!quantity) return { code: 'invalid-quantity' };
  if (quantity.length > maximum.length || (quantity.length === maximum.length && quantity > maximum)) {
    return { code: 'quantity-too-large' };
  }
  return { quantity };
}

export function validateProductionEdit(input: string, date: string, week: string, product: string):
  { quantity: string } | { errors: PlanFieldError[] } {
  const result = productionQuantity(input);
  const errors: PlanFieldError[] = [];
  if ('code' in result) {
    const messages = {
      'invalid-quantity': invalidProductionMessage,
      'whole-quantity-required': wholeQuantityMessage,
      'quantity-too-large': quantityLimitMessage(product),
    };
    errors.push({ field: 'quantity', code: result.code, message: messages[result.code] });
  }
  if (!parseDateOnly(date)) {
    errors.push({ field: 'productionDate', code: 'invalid-date', message: invalidProductionMessage });
  } else if (!isInIsoWeek(date, week)) {
    errors.push({ field: 'productionDate', code: 'outside-week', message: `Cannot update production date: date must remain within selected week ${week}.` });
  }
  return errors.length === 0 && 'quantity' in result ? result : { errors };
}
