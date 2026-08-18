import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: {
        meals: { include: { deliverySlot: true, address: true, items: { include: { menuItem: true } } } },
        payment: true,
        coupon: true,
      },
    });
    if (!booking || (booking.userId !== user.id && user.role !== 'ADMIN')) {
      throw new Error('FORBIDDEN');
    }
    return NextResponse.json({ booking });
  } catch (err) {
    return handleApiError(err);
  }
}
