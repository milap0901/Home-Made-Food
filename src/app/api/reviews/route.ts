import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';
import { z } from 'zod';

const schema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().max(500).optional() });

export async function GET() {
  try {
    const reviews = await prisma.review.findMany({
      where: { approved: true },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return NextResponse.json({ reviews });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = schema.parse(await req.json());

    const hasDelivered = await prisma.bookingMeal.findFirst({
      where: { status: 'DELIVERED', booking: { userId: user.id } },
    });
    if (!hasDelivered) return apiError('You can review us after your first delivered tiffin.');

    const review = await prisma.review.create({ data: { userId: user.id, rating: data.rating, comment: data.comment } });
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
