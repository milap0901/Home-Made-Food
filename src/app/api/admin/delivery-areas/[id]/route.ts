import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { deliveryAreaAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const data = deliveryAreaAdminSchema.parse(await req.json());
    const area = await prisma.deliveryArea.update({ where: { id: params.id }, data });
    return NextResponse.json({ area });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    await prisma.deliveryArea.update({ where: { id: params.id }, data: { active: false } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
