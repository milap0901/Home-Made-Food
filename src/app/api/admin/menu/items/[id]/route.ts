import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { menuItemAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const data = menuItemAdminSchema.parse(await req.json());
    const item = await prisma.menuItem.update({ where: { id: params.id }, data: { ...data, imageUrl: data.imageUrl || null } });
    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    // Soft-delete pattern: menu items referenced by past bookings can't be hard-deleted.
    const inUse = await prisma.bookingItem.findFirst({ where: { menuItemId: params.id } });
    if (inUse) {
      await prisma.menuItem.update({ where: { id: params.id }, data: { active: false, available: false } });
      return NextResponse.json({ ok: true, softDeleted: true });
    }
    await prisma.menuItem.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
