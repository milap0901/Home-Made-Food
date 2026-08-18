import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { couponAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function GET() {
  try {
    await requireAdmin();
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json({ coupons });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const data = couponAdminSchema.parse(await req.json());
    const coupon = await prisma.coupon.create({
      data: {
        ...data,
        code: data.code.toUpperCase().trim(),
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
