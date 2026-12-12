import Decimal from 'decimal.js';

Decimal.set({ precision: 40 });

export const MAX_PRODUCTION_QUANTITY = new Decimal('1000000');
export const MAX_MATERIAL_QUANTITY = new Decimal('1000000000000.000');

export const parseDecimal = (value: string | undefined): Decimal | undefined => {
  if (value === undefined || value.trim() === '' || !/^-?\d+(?:\.\d{1,3})?$/.test(value)) return undefined;
  const parsed = new Decimal(value);
  return parsed.isFinite() ? parsed : undefined;
};

export const formatDecimal = (value: Decimal): string => value.toDecimalPlaces(3).toFixed(3).replace(/\.?0+$/, '') || '0';
