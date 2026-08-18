import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError } from '@/lib/api';

export async function GET() {
  try {
    await requireAdmin();
    const customers = await prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      include: {
        addresses: true,
        bookings: { select: { total: true, status: true, createdAt: true } },
        subscriptions: { where: { active: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const summarized = customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      addresses: c.addresses,
      totalBookings: c.bookings.length,
      totalSpending: c.bookings
        .filter((b) => b.status === 'CONFIRMED')
        .reduce((sum, b) => sum + Number(b.total), 0),
      activeSubscription: c.subscriptions.length > 0,
      joinedAt: c.createdAt,
    }));

    return NextResponse.json({ customers: summarized });
  } catch (err) {
    return handleApiError(err);
  }
}
