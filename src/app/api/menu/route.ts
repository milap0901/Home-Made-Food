import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handleApiError } from '@/lib/api';

// Public: returns active categories + items, and (if `date`+`mealType` given) the
// daily menu availability for that date so the frontend can restrict selection.
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');
    const mealType = searchParams.get('mealType');

    const categories = await prisma.menuCategory.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: { where: { active: true }, orderBy: { name: 'asc' } },
      },
    });

    let dailyMenuItemIds: string[] | null = null;
    if (date && mealType) {
      const dailyMenu = await prisma.dailyMenu.findUnique({
        where: { date_mealType: { date: new Date(date), mealType: mealType as 'LUNCH' | 'DINNER' } },
        include: { items: true },
      });
      dailyMenuItemIds = dailyMenu ? dailyMenu.items.map((i) => i.menuItemId) : [];
    }

    const standardTiffin = await prisma.standardTiffin.findFirst({
      where: { active: true },
      include: { items: { include: { menuItem: true } } },
    });

    return NextResponse.json({ categories, dailyMenuItemIds, standardTiffin });
  } catch (err) {
    return handleApiError(err);
  }
}
