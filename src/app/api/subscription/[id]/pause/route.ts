import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';
import { isModifiable, releaseSlotCapacity } from '@/server/business-rules';
import { z } from 'zod';

const schema = z.object({ from: z.string(), to: z.string() });

// Pausing a subscription auto-skips eligible (still-modifiable) scheduled meals in the pause window.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const sub = await prisma.subscription.findUnique({ where: { id: params.id } });
    if (!sub || sub.userId !== user.id) throw new Error('FORBIDDEN');

    const { from, to } = schema.parse(await req.json());
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (fromDate > toDate) return apiError('Pause start date must be before end date.');

    const meals = await prisma.bookingMeal.findMany({
      where: {
        status: 'SCHEDULED',
        date: { gte: fromDate, lte: toDate },
        booking: { userId: user.id, status: 'CONFIRMED' },
      },
    });

    let skipped = 0;
    for (const meal of meals) {
      const check = await isModifiable(meal.date, meal.mealType);
      if (!check.allowed) continue;
      await prisma.$transaction(async (tx) => {
        await releaseSlotCapacity(tx, meal.deliverySlotId, meal.date);
        await tx.bookingMeal.update({ where: { id: meal.id }, data: { status: 'SKIPPED' } });
      });
      skipped++;
    }

    const subscription = await prisma.subscription.update({
      where: { id: params.id },
      data: { pausedFrom: fromDate, pausedTo: toDate },
    });

    return NextResponse.json({ subscription, mealsSkipped: skipped });
  } catch (err) {
    return handleApiError(err);
  }
}
