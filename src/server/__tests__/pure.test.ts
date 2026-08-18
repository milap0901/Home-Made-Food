import { describe, it, expect } from 'vitest';
import { isBeforeCutoff, computeDiscount, computeTotals, computeCutoffInstant } from '@/server/pure';

describe('booking cutoff', () => {
  it('lunch cutoff is the previous day at the configured time', () => {
    const deliveryDate = new Date('2026-08-20T00:00:00Z');
    const cutoff = computeCutoffInstant(deliveryDate, 'LUNCH', '20:00');
    expect(cutoff.toISOString()).toBe('2026-08-19T20:00:00.000Z');
  });

  it('dinner cutoff is the same day at the configured time', () => {
    const deliveryDate = new Date('2026-08-20T00:00:00Z');
    const cutoff = computeCutoffInstant(deliveryDate, 'DINNER', '14:00');
    expect(cutoff.toISOString()).toBe('2026-08-20T14:00:00.000Z');
  });

  it('allows booking lunch before the previous-day 8pm cutoff', () => {
    const deliveryDate = new Date('2026-08-20T00:00:00Z');
    const now = new Date('2026-08-19T19:59:00Z');
    expect(isBeforeCutoff(deliveryDate, 'LUNCH', '20:00', now)).toBe(true);
  });

  it('blocks booking lunch after the previous-day 8pm cutoff', () => {
    const deliveryDate = new Date('2026-08-20T00:00:00Z');
    const now = new Date('2026-08-19T20:01:00Z');
    expect(isBeforeCutoff(deliveryDate, 'LUNCH', '20:00', now)).toBe(false);
  });

  it('blocks booking dinner exactly at the cutoff instant', () => {
    const deliveryDate = new Date('2026-08-20T00:00:00Z');
    const now = new Date('2026-08-20T14:00:00Z');
    expect(isBeforeCutoff(deliveryDate, 'DINNER', '14:00', now)).toBe(false);
  });
});

describe('coupon discount calculation', () => {
  it('computes percentage discount', () => {
    expect(computeDiscount(500, 'PERCENTAGE', 10, null)).toBe(50);
  });

  it('caps percentage discount at maxDiscount', () => {
    expect(computeDiscount(1000, 'PERCENTAGE', 50, 100)).toBe(100);
  });

  it('computes fixed discount', () => {
    expect(computeDiscount(500, 'FIXED', 75, null)).toBe(75);
  });

  it('never discounts more than the subtotal', () => {
    expect(computeDiscount(50, 'FIXED', 200, null)).toBe(50);
  });

  it('never produces a negative discount', () => {
    expect(computeDiscount(100, 'FIXED', -20, null)).toBe(0);
  });
});

describe('totals calculation', () => {
  it('applies tax on top of subtotal + delivery - discount', () => {
    const { tax, total } = computeTotals({ subtotal: 200, deliveryFee: 20, discount: 20, taxPercent: 5 });
    expect(tax).toBe(10);
    expect(total).toBe(210);
  });

  it('produces zero tax when taxPercent is zero', () => {
    const { tax, total } = computeTotals({ subtotal: 150, deliveryFee: 0, discount: 0, taxPercent: 0 });
    expect(tax).toBe(0);
    expect(total).toBe(150);
  });

  it('never lets taxable amount go negative when discount exceeds subtotal+delivery', () => {
    const { tax, total } = computeTotals({ subtotal: 50, deliveryFee: 0, discount: 100, taxPercent: 10 });
    expect(tax).toBe(0);
    expect(total).toBe(0);
  });
});
