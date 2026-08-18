import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSlotAvailability, isDateOpen, isWithinBookingCutoff } from '@/server/business-rules';
import { handleApiError, apiError } from '@/lib/api';

// Public: list delivery slots for a meal type on a given date, with live availability.
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get('date');
    const mealType = searchParams.get('mealType') as 'LUNCH' | 'DINNER' | null;
    if (!dateStr || !mealType) return apiError('date and mealType are required.');

    const date = new Date(dateStr);
    const dayCheck = await isDateOpen(date);
    const cutoffCheck = await isWithinBookingCutoff(date, mealType);

    const slots = await prisma.deliverySlot.findMany({
      where: { mealType, active: true },
      orderBy: { startTime: 'asc' },
    });

    const withAvailability = await Promise.all(
      slots.map(async (slot) => {
        const availability = await getSlotAvailability(slot.id, date);
        return { ...slot, availability };
      })
    );

    return NextResponse.json({
      slots: withAvailability,
      dateOpen: dayCheck.open,
      dateClosedReason: dayCheck.reason,
      bookingAllowed: cutoffCheck.allowed,
      cutoffReason: cutoffCheck.reason,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
