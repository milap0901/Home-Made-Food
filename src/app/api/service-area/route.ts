import { NextRequest, NextResponse } from 'next/server';
import { isPincodeServiceable } from '@/server/business-rules';
import { handleApiError, apiError } from '@/lib/api';

export async function POST(req: NextRequest) {
  try {
    const { pincode } = await req.json();
    if (!pincode) return apiError('Pincode is required.');
    const area = await isPincodeServiceable(pincode);
    if (!area) {
      return NextResponse.json({ serviceable: false, message: "Sorry, we currently don't deliver to this area." });
    }
    return NextResponse.json({ serviceable: true, area });
  } catch (err) {
    return handleApiError(err);
  }
}
