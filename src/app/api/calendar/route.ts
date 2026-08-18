import { NextResponse } from 'next/server';
import { isDateOpen, isWithinBookingCutoff, dateOnly } from '@/server/business-rules';

// Public: returns open/closed + lunch/dinner bookability for the next 30 days, for the booking calendar.
export async function GET() {
  const days = [];
  const today = dateOnly(new Date());

  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() + i);

    const dayCheck = await isDateOpen(date);
    const lunchCheck = await isWithinBookingCutoff(date, 'LUNCH');
    const dinnerCheck = await isWithinBookingCutoff(date, 'DINNER');

    days.push({
      date: date.toISOString().slice(0, 10),
      open: dayCheck.open,
      reason: dayCheck.reason,
      lunchBookable: dayCheck.open && lunchCheck.allowed,
      dinnerBookable: dayCheck.open && dinnerCheck.allowed,
    });
  }

  return NextResponse.json({ days });
}
