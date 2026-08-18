import { prisma } from '@/lib/prisma';
import type { MealType } from '@prisma/client';
import { isBeforeCutoff } from '@/server/pure';

/**
 * Central business-rules engine. All cutoff / closed-day / pricing / capacity
 * checks MUST go through here on the server — never trust client-computed values.
 */

export async function getSettings() {
  const settings = await prisma.businessSetting.findUnique({ where: { id: 'singleton' } });
  if (settings) return settings;
  return prisma.businessSetting.create({ data: { id: 'singleton' } });
}

/** Returns true if `date` (a calendar date, no time) is open for business. */
export async function isDateOpen(date: Date): Promise<{ open: boolean; reason?: string }> {
  const settings = await getSettings();
  const dow = date.getUTCDay();
  if (settings.weeklyClosedDays.includes(dow)) {
    return { open: false, reason: 'Business is closed on this day of the week.' };
  }
  const holiday = await prisma.holiday.findUnique({ where: { date: dateOnly(date) } });
  if (holiday) {
    return { open: false, reason: holiday.reason ?? 'Closed for holiday.' };
  }
  return { open: true };
}

export function dateOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Checks whether a booking/modification for a given delivery date + meal type
 * is still allowed given the configured cutoff times, relative to `now`.
 */
export async function isWithinBookingCutoff(
  deliveryDate: Date,
  mealType: MealType,
  now: Date = new Date()
): Promise<{ allowed: boolean; reason?: string }> {
  const settings = await getSettings();
  const cutoffStr = mealType === 'LUNCH' ? settings.lunchCutoffTime : settings.dinnerCutoffTime;

  if (!isBeforeCutoff(deliveryDate, mealType, cutoffStr, now)) {
    return {
      allowed: false,
      reason: `Booking for this ${mealType.toLowerCase()} closed at ${cutoffStr} ${
        mealType === 'LUNCH' ? 'the previous day' : 'today'
      }.`,
    };
  }
  return { allowed: true };
}

/** Whether a scheduled meal can still be modified/skipped (kitchen prep cutoff). */
export async function isModifiable(
  deliveryDate: Date,
  mealType: MealType,
  now: Date = new Date()
): Promise<{ allowed: boolean; reason?: string }> {
  const settings = await getSettings();
  const cutoffStr = mealType === 'LUNCH' ? settings.lunchCutoffTime : settings.dinnerCutoffTime;

  if (!isBeforeCutoff(deliveryDate, mealType, cutoffStr, now)) {
    return {
      allowed: false,
      reason: 'This meal can no longer be modified because kitchen preparation has started.',
    };
  }
  return { allowed: true };
}

/**
 * Atomically reserves capacity for a delivery slot on a given date.
 * Uses an upsert + conditional update inside the passed transaction client
 * to avoid race conditions between concurrent bookings for the last slot.
 */
export async function reserveSlotCapacity(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  deliverySlotId: string,
  date: Date
): Promise<{ ok: boolean; reason?: string }> {
  const slot = await tx.deliverySlot.findUnique({ where: { id: deliverySlotId } });
  if (!slot || !slot.active) return { ok: false, reason: 'This delivery slot is no longer available.' };

  const day = dateOnly(date);

  await tx.slotBookingCount.upsert({
    where: { deliverySlotId_date: { deliverySlotId, date: day } },
    create: { deliverySlotId, date: day, count: 0 },
    update: {},
  });

  // Conditional update: only increments if count < capacity. executeRaw-free approach
  // using updateMany with a where clause guarantees atomicity under the transaction.
  const result = await tx.slotBookingCount.updateMany({
    where: { deliverySlotId, date: day, count: { lt: slot.capacity } },
    data: { count: { increment: 1 } },
  });

  if (result.count === 0) {
    return { ok: false, reason: 'This delivery slot just became full. Please choose another time slot.' };
  }
  return { ok: true };
}

export async function releaseSlotCapacity(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  deliverySlotId: string,
  date: Date
) {
  const day = dateOnly(date);
  await tx.slotBookingCount.updateMany({
    where: { deliverySlotId, date: day, count: { gt: 0 } },
    data: { count: { decrement: 1 } },
  });
}

export async function getSlotAvailability(deliverySlotId: string, date: Date) {
  const slot = await prisma.deliverySlot.findUnique({ where: { id: deliverySlotId } });
  if (!slot) return null;
  const day = dateOnly(date);
  const counter = await prisma.slotBookingCount.findUnique({
    where: { deliverySlotId_date: { deliverySlotId, date: day } },
  });
  const used = counter?.count ?? 0;
  return { capacity: slot.capacity, used, available: Math.max(slot.capacity - used, 0) };
}

/** Checks a pincode against configured serviceable delivery areas. */
export async function isPincodeServiceable(pincode: string) {
  const areas = await prisma.deliveryArea.findMany({ where: { active: true } });
  const area = areas.find((a) => a.pincodes.includes(pincode));
  return area ?? null;
}
