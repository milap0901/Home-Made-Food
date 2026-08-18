import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { menuItemAdminSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function GET() {
  try {
    await requireAdmin();
    const items = await prisma.menuItem.findMany({ include: { category: true }, orderBy: { name: 'asc' } });
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const data = menuItemAdminSchema.parse(await req.json());
    const item = await prisma.menuItem.create({ data: { ...data, imageUrl: data.imageUrl || null } });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
