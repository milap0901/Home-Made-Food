/**
 * Pure, DB-free business logic — kept separate so it can be unit tested without a database.
 */

export function parseHHMM(value: string): { h: number; m: number } {
  const [h, m] = value.split(':').map(Number);
  return { h, m };
}

/** Computes the exact cutoff instant for a delivery date + meal type. */
export function computeCutoffInstant(deliveryDate: Date, mealType: 'LUNCH' | 'DINNER', cutoffTimeStr: string): Date {
  const { h, m } = parseHHMM(cutoffTimeStr);
  const cutoff = new Date(deliveryDate);
  if (mealType === 'LUNCH') cutoff.setUTCDate(cutoff.getUTCDate() - 1);
  cutoff.setUTCHours(h, m, 0, 0);
  return cutoff;
}

export function isBeforeCutoff(deliveryDate: Date, mealType: 'LUNCH' | 'DINNER', cutoffTimeStr: string, now: Date): boolean {
  const cutoff = computeCutoffInstant(deliveryDate, mealType, cutoffTimeStr);
  return now.getTime() < cutoff.getTime();
}

export type DiscountType = 'PERCENTAGE' | 'FIXED';

export function computeDiscount(subtotal: number, type: DiscountType, value: number, maxDiscount: number | null): number {
  let discount = type === 'PERCENTAGE' ? (subtotal * value) / 100 : value;
  if (maxDiscount !== null) discount = Math.min(discount, maxDiscount);
  return Math.min(Math.max(discount, 0), subtotal);
}

export interface TotalsInput {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  taxPercent: number;
}

export function computeTotals({ subtotal, deliveryFee, discount, taxPercent }: TotalsInput) {
  const taxable = Math.max(subtotal + deliveryFee - discount, 0);
  const tax = Math.round(taxable * (taxPercent / 100) * 100) / 100;
  const total = Math.round((taxable + tax) * 100) / 100;
  return { tax, total };
}
