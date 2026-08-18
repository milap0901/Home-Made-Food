import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api';

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  message: z.string().min(5).max(2000),
});

// Integration point: wire this to email/CRM/WhatsApp in production (see EMAIL_API_KEY in .env.example).
export async function POST(req: NextRequest) {
  try {
    const data = schema.parse(await req.json());
    console.log('[contact:mock]', data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
