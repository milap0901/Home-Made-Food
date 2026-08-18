import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';
import { z } from 'zod';

export async function GET() {
  try {
    const user = await requireUser();
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
      include: { mealPlan: true },
      orderBy: { createdAt: 'desc' },
    });
    const plans = await prisma.mealPlan.findMany({ where: { active: true } });
    return NextResponse.json({ subscriptions, plans });
  } catch (err) {
    return handleApiError(err);
  }
}

const createSchema = z.object({ mealPlanId: z.string().cuid(), startDate: z.string() });

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const { mealPlanId, startDate } = createSchema.parse(await req.json());
    const plan = await prisma.mealPlan.findUnique({ where: { id: mealPlanId } });
    if (!plan || !plan.active) return apiError('This plan is not available.');

    const start = new Date(startDate);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + plan.durationDays);

    const subscription = await prisma.subscription.create({
      data: { userId: user.id, mealPlanId: plan.id, startDate: start, endDate: end, mealsRemaining: plan.numberOfMeals },
    });
    return NextResponse.json({ subscription }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
