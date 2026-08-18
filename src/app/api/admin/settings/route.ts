import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { businessSettingsSchema } from '@/lib/validation';
import { handleApiError } from '@/lib/api';
import { getSettings } from '@/server/business-rules';

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();
    const data = businessSettingsSchema.parse(await req.json());
    const settings = await prisma.businessSetting.upsert({
      where: { id: 'singleton' },
      create: { id: 'singleton', ...data, email: data.email || null },
      update: { ...data, email: data.email || null },
    });
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}
