import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { couponValidateSchema } from '@/lib/validation';
import { prisma } from '@/lib/prisma';
import { handleApiError, apiError } from '@/lib/api';

export async function POST(req: NextRequest) {
  try {
    await requireUser();
    const { code, subtotal } = couponValidateSchema.parse(await req.json());

    const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase().trim() } });
    if (!coupon || !coupon.active) return apiError('Invalid coupon code.');
    if (coupon.expiresAt && coupon.expiresAt < new Date()) return apiError('This coupon has expired.');
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return apiError('This coupon has reached its usage limit.');
    }
    if (subtotal < Number(coupon.minOrderAmount)) {
      return apiError(`Minimum order of ₹${coupon.minOrderAmount} required for this coupon.`);
    }

    let discount = coupon.discountType === 'PERCENTAGE' ? (subtotal * Number(coupon.discountValue)) / 100 : Number(coupon.discountValue);
    if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
    discount = Math.min(discount, subtotal);

    return NextResponse.json({ valid: true, discount, code: coupon.code });
  } catch (err) {
    return handleApiError(err);
  }
}
