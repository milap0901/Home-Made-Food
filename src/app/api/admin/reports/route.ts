import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    if (!from || !to) return apiError('from and to dates are required.');

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const bookings = await prisma.booking.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate } },
      include: { meals: { include: { items: { include: { menuItem: true } } } } },
    });

    const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
    const totalSales = confirmed.reduce((sum, b) => sum + Number(b.total), 0);

    const allMeals = bookings.flatMap((b) => b.meals);
    const completed = allMeals.filter((m) => m.status === 'DELIVERED').length;
    const cancelled = allMeals.filter((m) => m.status === 'CANCELLED').length;
    const skipped = allMeals.filter((m) => m.status === 'SKIPPED').length;

    const itemCounts = new Map<string, number>();
    for (const meal of allMeals) {
      for (const item of meal.items) {
        itemCounts.set(item.menuItem.name, (itemCounts.get(item.menuItem.name) ?? 0) + item.quantity);
      }
    }
    const mostOrdered = [...itemCounts.entries()]
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);

    const areaCounts = new Map<string, number>();
    const addressIds = [...new Set(allMeals.map((m) => m.addressId))];
    const addresses = await prisma.address.findMany({ where: { id: { in: addressIds } } });
    for (const meal of allMeals) {
      const address = addresses.find((a) => a.id === meal.addressId);
      if (address) areaCounts.set(address.area, (areaCounts.get(address.area) ?? 0) + 1);
    }

    const newCustomersCount = await prisma.user.count({
      where: { role: 'CUSTOMER', createdAt: { gte: fromDate, lte: toDate } },
    });

    return NextResponse.json({
      sales: { totalSales, totalOrders: bookings.length, completed, cancelled, skipped },
      food: { mostOrdered },
      customers: { newCustomers: newCustomersCount },
      delivery: {
        byArea: [...areaCounts.entries()].map(([area, count]) => ({ area, count })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
