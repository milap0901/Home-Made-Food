import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const schema = z.object({ name: z.string().min(2).max(100), phone: z.string().min(10).max(15).optional() });

export async function GET() {
  try {
    const user = await requireUser();
    const profile = await prisma.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, phone: true } });
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = schema.parse(await req.json());
    const profile = await prisma.user.update({ where: { id: user.id }, data, select: { name: true, email: true, phone: true } });
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}
