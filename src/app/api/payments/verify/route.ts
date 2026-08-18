import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { verifyPaymentSchema } from '@/lib/validation';
import { handleApiError, apiError } from '@/lib/api';
import { verifyPayment } from '@/server/payments';
import { notify } from '@/server/notifications';

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = verifyPaymentSchema.parse(await req.json());

    const booking = await prisma.booking.findUnique({ where: { id: data.bookingId }, include: { payment: true } });
    if (!booking || booking.userId !== user.id) throw new Error('FORBIDDEN');
    if (!booking.payment) return apiError('No payment order found for this booking.', 404);
    if (booking.payment.providerOrderId !== data.orderId) return apiError('Payment order mismatch.', 400);

    const result = verifyPayment({ orderId: data.orderId, paymentId: data.paymentId, signature: data.signature });

    if (!result.valid) {
      await prisma.payment.update({ where: { bookingId: booking.id }, data: { status: 'FAILED' } });
      return apiError(result.reason ?? 'Payment verification failed.', 400);
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { bookingId: booking.id },
        data: { status: 'PAID', providerPaymentId: data.paymentId, providerSignature: data.signature },
      }),
      prisma.booking.update({ where: { id: booking.id }, data: { status: 'CONFIRMED' } }),
    ]);

    await notify(user.id, 'PAYMENT_SUCCESSFUL', 'Payment successful', `Payment of ₹${booking.total} received for booking ${booking.bookingNumber}.`);
    await notify(user.id, 'BOOKING_CONFIRMED', 'Booking confirmed', `Your booking ${booking.bookingNumber} is confirmed.`);

    return NextResponse.json({ ok: true, bookingNumber: booking.bookingNumber });
  } catch (err) {
    return handleApiError(err);
  }
}
