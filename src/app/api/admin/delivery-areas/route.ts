import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { deliveryAreaAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function GET() {
  try {
    await requireAdmin();
    const areas = await prisma.deliveryArea.findMany({ orderBy: { name: 'asc' } });
    return NextResponse.json({ areas });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const data = deliveryAreaAdminSchema.parse(await req.json());
    const area = await prisma.deliveryArea.create({ data });
    return NextResponse.json({ area }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
