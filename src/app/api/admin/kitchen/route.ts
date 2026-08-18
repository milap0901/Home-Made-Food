import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';

// Aggregates confirmed booking items into total quantities the kitchen must prepare.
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
        items: { include: { menuItem: true } },
      },
    });

    const itemTotals = new Map<string, { name: string; quantity: number }>();
    const slotTotals = new Map<string, { slot: string; mealType: string; orders: number }>();

    for (const meal of meals) {
      const slotKey = meal.deliverySlot.id;
      const existingSlot = slotTotals.get(slotKey) ?? {
        slot: `${meal.deliverySlot.startTime} - ${meal.deliverySlot.endTime}`,
        mealType: meal.deliverySlot.mealType,
        orders: 0,
      };
      existingSlot.orders += 1;
      slotTotals.set(slotKey, existingSlot);

      for (const item of meal.items) {
        const existing = itemTotals.get(item.menuItemId) ?? { name: item.menuItem.name, quantity: 0 };
        existing.quantity += item.quantity;
        itemTotals.set(item.menuItemId, existing);
      }
    }

    return NextResponse.json({
      totalMeals: meals.length,
      itemTotals: [...itemTotals.values()].sort((a, b) => b.quantity - a.quantity),
      slotTotals: [...slotTotals.values()].sort((a, b) => a.slot.localeCompare(b.slot)),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
