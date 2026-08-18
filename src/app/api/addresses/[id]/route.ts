import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { addressSchema } from '@/lib/validation';
import { handleApiError, apiError } from '@/lib/api';

async function assertOwnership(userId: string, id: string) {
  const address = await prisma.address.findUnique({ where: { id } });
  if (!address || address.userId !== userId) throw new Error('FORBIDDEN');
  return address;
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    await assertOwnership(user.id, params.id);
    const data = addressSchema.parse(await req.json());

    if (data.isDefault) {
      await prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    }

    const address = await prisma.address.update({ where: { id: params.id }, data });
    return NextResponse.json({ address });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    await assertOwnership(user.id, params.id);

    const inUse = await prisma.bookingMeal.findFirst({ where: { addressId: params.id } });
    if (inUse) return apiError('This address is used by an existing booking and cannot be deleted.', 409);

    await prisma.address.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
