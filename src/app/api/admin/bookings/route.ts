import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError } from '@/lib/api';
import type { Prisma } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const bookingNumber = searchParams.get('bookingNumber');
    const phone = searchParams.get('phone');
    const date = searchParams.get('date');
    const mealType = searchParams.get('mealType');
    const status = searchParams.get('status');
    const paymentStatus = searchParams.get('paymentStatus');

    const where: Prisma.BookingWhereInput = {};
    if (bookingNumber) where.bookingNumber = { contains: bookingNumber, mode: 'insensitive' };
    if (phone) where.user = { phone: { contains: phone } };
    if (status) where.status = status as never;
    if (paymentStatus) where.payment = { status: paymentStatus as never };
    if (date || mealType) {
      where.meals = {
        some: {
          ...(date ? { date: new Date(date) } : {}),
          ...(mealType ? { mealType: mealType as never } : {}),
        },
      };
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        user: { select: { name: true, phone: true, email: true } },
        meals: { include: { deliverySlot: true, address: true } },
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return NextResponse.json({ bookings });
  } catch (err) {
    return handleApiError(err);
  }
}
