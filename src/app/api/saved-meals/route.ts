import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { savedMealSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';

export async function GET() {
  try {
    const user = await requireUser();
    const savedMeals = await prisma.savedMeal.findMany({
      where: { userId: user.id },
      include: { items: { include: { menuItem: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ savedMeals });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = savedMealSchema.parse(await req.json());

    const savedMeal = await prisma.savedMeal.create({
      data: {
        userId: user.id,
        name: data.name,
        items: { create: data.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })) },
      },
      include: { items: { include: { menuItem: true } } },
    });

    return NextResponse.json({ savedMeal }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
