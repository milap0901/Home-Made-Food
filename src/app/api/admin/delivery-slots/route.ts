import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { deliverySlotAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function GET() {
  try {
    await requireAdmin();
    const slots = await prisma.deliverySlot.findMany({ orderBy: [{ mealType: 'asc' }, { startTime: 'asc' }] });
    return NextResponse.json({ slots });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const data = deliverySlotAdminSchema.parse(await req.json());
    const slot = await prisma.deliverySlot.create({ data });
    return NextResponse.json({ slot }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
