import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError } from '@/lib/api';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: {
        user: true,
        meals: { include: { deliverySlot: true, address: true, items: { include: { menuItem: true } } } },
        payment: true,
        coupon: true,
      },
    });
    return NextResponse.json({ booking });
  } catch (err) {
    return handleApiError(err);
  }
}
