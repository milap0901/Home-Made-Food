import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { deliverySlotAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const data = deliverySlotAdminSchema.parse(await req.json());
    const slot = await prisma.deliverySlot.update({ where: { id: params.id }, data });
    return NextResponse.json({ slot });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    await prisma.deliverySlot.update({ where: { id: params.id }, data: { active: false } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
