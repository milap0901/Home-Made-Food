import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { savedMealSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const existing = await prisma.savedMeal.findUnique({ where: { id: params.id } });
    if (!existing || existing.userId !== user.id) throw new Error('FORBIDDEN');

    const data = savedMealSchema.parse(await req.json());
    await prisma.savedMealItem.deleteMany({ where: { savedMealId: params.id } });
    const savedMeal = await prisma.savedMeal.update({
      where: { id: params.id },
      data: {
        name: data.name,
        items: { create: data.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })) },
      },
      include: { items: { include: { menuItem: true } } },
    });

    return NextResponse.json({ savedMeal });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const existing = await prisma.savedMeal.findUnique({ where: { id: params.id } });
    if (!existing || existing.userId !== user.id) throw new Error('FORBIDDEN');

    await prisma.savedMeal.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
