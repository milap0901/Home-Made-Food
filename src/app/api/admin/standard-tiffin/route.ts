import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { handleApiError, apiError } from '@/lib/api';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(300).optional(),
  price: z.number().min(0),
  active: z.boolean(),
  items: z.array(z.object({ menuItemId: z.string().cuid(), quantity: z.number().int().min(1) })),
});

export async function GET() {
  try {
    await requireAdmin();
    const standard = await prisma.standardTiffin.findFirst({ include: { items: { include: { menuItem: true } } } });
    return NextResponse.json({ standard });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const data = schema.parse(await req.json());

    const existing = await prisma.standardTiffin.findFirst();
    if (existing) {
      await prisma.standardTiffinItem.deleteMany({ where: { standardTiffinId: existing.id } });
      const updated = await prisma.standardTiffin.update({
        where: { id: existing.id },
        data: {
          name: data.name,
          description: data.description,
          price: data.price,
          active: data.active,
          items: { create: data.items },
        },
        include: { items: { include: { menuItem: true } } },
      });
      return NextResponse.json({ standard: updated });
    }

    const created = await prisma.standardTiffin.create({
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        active: data.active,
        items: { create: data.items },
      },
      include: { items: { include: { menuItem: true } } },
    });
    return NextResponse.json({ standard: created }, { status: 201 });
  } catch (err) {
    return apiError(err instanceof Error ? err.message : 'Invalid input');
  }
}
