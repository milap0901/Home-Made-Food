import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { modifyMealSchema } from '@/lib/validation';
import { handleApiError, apiError } from '@/lib/api';
import { isModifiable, isPincodeServiceable, reserveSlotCapacity, releaseSlotCapacity } from '@/server/business-rules';
import { priceMeal } from '@/server/pricing';
import { notify } from '@/server/notifications';

async function loadOwnedMeal(userId: string, bookingId: string, mealId: string) {
  const meal = await prisma.bookingMeal.findUnique({
    where: { id: mealId },
    include: { booking: true },
  });
  if (!meal || meal.bookingId !== bookingId || meal.booking.userId !== userId) {
    throw new Error('FORBIDDEN');
  }
  return meal;
}

// PATCH: modify an eligible future meal (food, quantity, time slot, extras, address).
export async function PATCH(req: NextRequest, { params }: { params: { id: string; mealId: string } }) {
  try {
    const user = await requireUser();
    const meal = await loadOwnedMeal(user.id, params.id, params.mealId);

    const modCheck = await isModifiable(meal.date, meal.mealType);
    if (!modCheck.allowed) return apiError(modCheck.reason!, 409);
    if (meal.status !== 'SCHEDULED') return apiError('This meal cannot be modified in its current status.', 409);

    const data = modifyMealSchema.parse(await req.json());

    const nextAddressId = data.addressId ?? meal.addressId;
    if (data.addressId) {
      const address = await prisma.address.findUnique({ where: { id: data.addressId } });
      if (!address || address.userId !== user.id) return apiError('Invalid delivery address selected.');
      const area = await isPincodeServiceable(address.pincode);
      if (!area) return apiError(`Sorry, we currently don't deliver to ${address.area} (${address.pincode}).`);
    }

    const nextSlotId = data.deliverySlotId ?? meal.deliverySlotId;
    const nextItems =
      data.items ??
      (
        await prisma.bookingItem.findMany({ where: { bookingMealId: meal.id } })
      ).map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity, isExtra: i.isExtra }));
    const nextIsStandard = data.isStandard ?? meal.isStandard;

    const priced = await priceMeal({
      date: meal.date.toISOString(),
      mealType: meal.mealType,
      deliverySlotId: nextSlotId,
      addressId: nextAddressId,
      isStandard: nextIsStandard,
      items: nextItems,
      instructions: data.instructions ?? meal.instructions ?? undefined,
    });

    const updated = await prisma.$transaction(async (tx) => {
      if (nextSlotId !== meal.deliverySlotId) {
        const reservation = await reserveSlotCapacity(tx, nextSlotId, meal.date);
        if (!reservation.ok) throw new Error(reservation.reason);
        await releaseSlotCapacity(tx, meal.deliverySlotId, meal.date);
      }

      await tx.bookingItem.deleteMany({ where: { bookingMealId: meal.id } });

      return tx.bookingMeal.update({
        where: { id: meal.id },
        data: {
          deliverySlotId: nextSlotId,
          addressId: nextAddressId,
          isStandard: nextIsStandard,
          price: priced.price,
          instructions: priced.instructions,
          items: {
            create: priced.lineItems.map((li) => ({
              menuItemId: li.menuItemId,
              quantity: li.quantity,
              priceAtBooking: li.unitPrice,
              isExtra: li.isExtra,
            })),
          },
        },
        include: { items: { include: { menuItem: true } }, deliverySlot: true, address: true },
      });
    });

    // Recompute booking totals from all its meals.
    await recalculateBookingTotals(params.id);

    await notify(user.id, 'BOOKING_MODIFIED', 'Meal updated', `Your meal on ${meal.date.toDateString()} was updated.`);

    return NextResponse.json({ meal: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE: skip an eligible future meal.
export async function DELETE(_req: NextRequest, { params }: { params: { id: string; mealId: string } }) {
  try {
    const user = await requireUser();
    const meal = await loadOwnedMeal(user.id, params.id, params.mealId);

    const modCheck = await isModifiable(meal.date, meal.mealType);
    if (!modCheck.allowed) return apiError(modCheck.reason!, 409);
    if (meal.status !== 'SCHEDULED') return apiError('This meal cannot be skipped in its current status.', 409);

    await prisma.$transaction(async (tx) => {
      await releaseSlotCapacity(tx, meal.deliverySlotId, meal.date);
      await tx.bookingMeal.update({ where: { id: meal.id }, data: { status: 'SKIPPED' } });
    });

    await recalculateBookingTotals(params.id);

    await notify(user.id, 'BOOKING_MODIFIED', 'Meal skipped', `Your meal on ${meal.date.toDateString()} was skipped.`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

async function recalculateBookingTotals(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { meals: true, coupon: true },
  });
  if (!booking) return;

  const activeMeals = booking.meals.filter((m) => m.status !== 'SKIPPED' && m.status !== 'CANCELLED');
  const subtotal = activeMeals.reduce((sum, m) => sum + Number(m.price), 0);

  let discount = 0;
  if (booking.coupon) {
    const c = booking.coupon;
    discount = c.discountType === 'PERCENTAGE' ? (subtotal * Number(c.discountValue)) / 100 : Number(c.discountValue);
    if (c.maxDiscount) discount = Math.min(discount, Number(c.maxDiscount));
    discount = Math.min(discount, subtotal);
  }

  const taxable = Math.max(subtotal + Number(booking.deliveryFee) - discount, 0);
  const settings = await prisma.businessSetting.findUnique({ where: { id: 'singleton' } });
  const tax = Math.round(taxable * (Number(settings?.taxPercent ?? 0) / 100) * 100) / 100;
  const total = Math.round((taxable + tax) * 100) / 100;

  await prisma.booking.update({
    where: { id: bookingId },
    data: { subtotal, discount, tax, total },
  });
}
