import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { categoryAdminSchema } from '@/lib/validation';
import { handleApiError, apiError } from '@/lib/api';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const data = categoryAdminSchema.parse(await req.json());
    const category = await prisma.menuCategory.update({ where: { id: params.id }, data });
    return NextResponse.json({ category });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const inUse = await prisma.menuItem.findFirst({ where: { categoryId: params.id } });
    if (inUse) return apiError('Cannot delete a category that still has menu items. Move or delete them first.', 409);
    await prisma.menuCategory.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
