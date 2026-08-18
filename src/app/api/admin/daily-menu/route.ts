import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { dailyMenuAdminSchema } from '@/lib/validation';
import { handleApiError, apiError } from '@/lib/api';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const dailyMenus = await prisma.dailyMenu.findMany({
      where: from && to ? { date: { gte: new Date(from), lte: new Date(to) } } : undefined,
      include: { items: { include: { menuItem: true } } },
      orderBy: { date: 'asc' },
    });
    return NextResponse.json({ dailyMenus });
  } catch (err) {
    return handleApiError(err);
  }
}

// Upsert: sets the full item list for a date+mealType.
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const data = dailyMenuAdminSchema.parse(await req.json());
    const date = new Date(data.date);

    if (data.menuItemIds.length === 0) {
      await prisma.dailyMenu.deleteMany({ where: { date, mealType: data.mealType } });
      return NextResponse.json({ ok: true, cleared: true });
    }

    const dailyMenu = await prisma.dailyMenu.upsert({
      where: { date_mealType: { date, mealType: data.mealType } },
      create: {
        date,
        mealType: data.mealType,
        items: { create: data.menuItemIds.map((id) => ({ menuItemId: id })) },
      },
      update: {},
      include: { items: true },
    });

    // Reset item list to exactly what was submitted.
    await prisma.dailyMenuItem.deleteMany({ where: { dailyMenuId: dailyMenu.id } });
    await prisma.dailyMenuItem.createMany({
      data: data.menuItemIds.map((id) => ({ dailyMenuId: dailyMenu.id, menuItemId: id })),
    });

    const result = await prisma.dailyMenu.findUnique({
      where: { id: dailyMenu.id },
      include: { items: { include: { menuItem: true } } },
    });

    return NextResponse.json({ dailyMenu: result }, { status: 201 });
  } catch (err) {
    if (err instanceof Error) return apiError(err.message);
    return handleApiError(err);
  }
}
