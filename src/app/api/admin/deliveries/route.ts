import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';

// Returns confirmed meals for a given date (+optional mealType/area), grouped by delivery slot.
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get('date');
    const mealType = searchParams.get('mealType');
    const area = searchParams.get('area');
    if (!dateStr) return apiError('date is required.');

    const meals = await prisma.bookingMeal.findMany({
      where: {
        date: new Date(dateStr),
        status: { notIn: ['SKIPPED', 'CANCELLED'] },
        booking: { status: 'CONFIRMED' },
        ...(mealType ? { mealType: mealType as never } : {}),
        ...(area ? { address: { area } } : {}),
      },
      include: {
        deliverySlot: true,
        address: true,
        items: { include: { menuItem: true } },
        booking: { include: { user: { select: { name: true, phone: true } } } },
      },
      orderBy: [{ deliverySlot: { startTime: 'asc' } }],
    });

    const groups = new Map<string, { slot: (typeof meals)[number]['deliverySlot']; meals: typeof meals }>();
    for (const meal of meals) {
      const key = meal.deliverySlot.id;
      if (!groups.has(key)) groups.set(key, { slot: meal.deliverySlot, meals: [] });
      groups.get(key)!.meals.push(meal);
    }

    const slotGroups = [...groups.values()].sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime));

    return NextResponse.json({ slotGroups, total: meals.length });
  } catch (err) {
    return handleApiError(err);
  }
}
