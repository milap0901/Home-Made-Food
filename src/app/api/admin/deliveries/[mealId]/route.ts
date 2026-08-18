import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { bookingStatusUpdateSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';
import { notify } from '@/server/notifications';

const NOTIFY_MAP: Record<string, { type: 'TIFFIN_PREPARING' | 'OUT_FOR_DELIVERY' | 'DELIVERED'; title: string } | undefined> = {
  PREPARING: { type: 'TIFFIN_PREPARING', title: 'Your tiffin is being prepared' },
  OUT_FOR_DELIVERY: { type: 'OUT_FOR_DELIVERY', title: 'Your tiffin is out for delivery' },
  DELIVERED: { type: 'DELIVERED', title: 'Your tiffin has been delivered' },
};

export async function PATCH(req: NextRequest, { params }: { params: { mealId: string } }) {
  try {
    await requireAdmin();
    const { status } = bookingStatusUpdateSchema.parse(await req.json());

    const meal = await prisma.bookingMeal.update({
      where: { id: params.mealId },
      data: { status },
      include: { booking: true },
    });

    const notifInfo = NOTIFY_MAP[status];
    if (notifInfo) {
      await notify(meal.booking.userId, notifInfo.type, notifInfo.title, `Booking ${meal.booking.bookingNumber}, meal on ${meal.date.toDateString()}.`);
    }

    return NextResponse.json({ meal });
  } catch (err) {
    return handleApiError(err);
  }
}
