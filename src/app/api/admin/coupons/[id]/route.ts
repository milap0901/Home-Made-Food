import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { couponAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const data = couponAdminSchema.parse(await req.json());
    const coupon = await prisma.coupon.update({
      where: { id: params.id },
      data: { ...data, code: data.code.toUpperCase().trim(), expiresAt: data.expiresAt ? new Date(data.expiresAt) : null },
    });
    return NextResponse.json({ coupon });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    await prisma.coupon.update({ where: { id: params.id }, data: { active: false } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
