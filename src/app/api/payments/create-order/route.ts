import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';
import { createPaymentOrder } from '@/server/payments';

// Re-issues a payment order for an existing pending booking (e.g. retry after failure).
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const { bookingId } = await req.json();

    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
    if (!booking || booking.userId !== user.id) throw new Error('FORBIDDEN');
    if (booking.payment?.status === 'PAID') return apiError('This booking is already paid.', 409);

    const order = await createPaymentOrder(booking.id, Number(booking.total));

    await prisma.payment.upsert({
      where: { bookingId: booking.id },
      create: { bookingId: booking.id, provider: order.provider, providerOrderId: order.orderId, amount: booking.total, status: 'PENDING' },
      update: { provider: order.provider, providerOrderId: order.orderId, status: 'PENDING' },
    });

    return NextResponse.json({ payment: order });
  } catch (err) {
    return handleApiError(err);
  }
}
