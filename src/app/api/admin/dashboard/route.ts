import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError } from '@/lib/api';
import { dateOnly } from '@/server/business-rules';

export async function GET() {
  try {
    await requireAdmin();

    const today = dateOnly(new Date());
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    const todayMeals = await prisma.bookingMeal.findMany({
      where: { date: today, booking: { status: 'CONFIRMED' } },
    });
    const tomorrowMeals = await prisma.bookingMeal.findMany({
      where: { date: tomorrow, booking: { status: { in: ['CONFIRMED', 'PENDING'] } } },
    });

    const todayRevenue = await prisma.bookingMeal.aggregate({
      where: { date: today, booking: { status: 'CONFIRMED' } },
      _sum: { price: true },
    });

    const countByStatus = (list: typeof todayMeals, status: string) => list.filter((m) => m.status === status).length;

    return NextResponse.json({
      todayOrders: todayMeals.length,
      todayRevenue: Number(todayRevenue._sum.price ?? 0),
      lunchOrders: todayMeals.filter((m) => m.mealType === 'LUNCH').length,
      dinnerOrders: todayMeals.filter((m) => m.mealType === 'DINNER').length,
      pending: countByStatus(todayMeals, 'SCHEDULED'),
      preparing: countByStatus(todayMeals, 'PREPARING'),
      outForDelivery: countByStatus(todayMeals, 'OUT_FOR_DELIVERY'),
      delivered: countByStatus(todayMeals, 'DELIVERED'),
      cancelled: countByStatus(todayMeals, 'CANCELLED') + countByStatus(todayMeals, 'SKIPPED'),
      tomorrowTotalMeals: tomorrowMeals.length,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
