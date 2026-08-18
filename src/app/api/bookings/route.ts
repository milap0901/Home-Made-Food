import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { createBookingSchema } from '@/lib/validation';
import { handleApiError, apiError, bookingNumber } from '@/lib/api';
import { isDateOpen, isWithinBookingCutoff, reserveSlotCapacity, isPincodeServiceable } from '@/server/business-rules';
import { priceMeal, priceBooking, computeDeliveryFee, type PricedMeal } from '@/server/pricing';
import { createPaymentOrder } from '@/server/payments';

export async function GET() {
  try {
    const user = await requireUser();
    const bookings = await prisma.booking.findMany({
      where: { userId: user.id },
      include: {
        meals: { include: { deliverySlot: true, address: true, items: { include: { menuItem: true } } } },
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ bookings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = createBookingSchema.parse(await req.json());

    // Validate every meal: business open, cutoff, serviceable address, then price.
    const pricedMeals: PricedMeal[] = [];
    for (const meal of data.meals) {
      const date = new Date(meal.date);

      const dayCheck = await isDateOpen(date);
      if (!dayCheck.open) return apiError(`${meal.date}: ${dayCheck.reason}`);

      const cutoffCheck = await isWithinBookingCutoff(date, meal.mealType);
      if (!cutoffCheck.allowed) return apiError(`${meal.date}: ${cutoffCheck.reason}`);

      const address = await prisma.address.findUnique({ where: { id: meal.addressId } });
      if (!address || address.userId !== user.id) return apiError('Invalid delivery address selected.');

      const area = await isPincodeServiceable(address.pincode);
      if (!area) return apiError(`Sorry, we currently don't deliver to ${address.area} (${address.pincode}).`);

      const priced = await priceMeal(meal);
      pricedMeals.push(priced);
    }

    const deliveryFee = await computeDeliveryFee(data.meals.map((m) => m.addressId));
    const { totals, coupon } = await priceBooking(pricedMeals, data.couponCode, deliveryFee);

    // Transaction: atomically reserve slot capacity for every meal, then create booking.
    const booking = await prisma.$transaction(async (tx) => {
      for (const meal of data.meals) {
        const reservation = await reserveSlotCapacity(tx, meal.deliverySlotId, new Date(meal.date));
        if (!reservation.ok) throw new Error(reservation.reason);
      }

      const created = await tx.booking.create({
        data: {
          bookingNumber: bookingNumber(),
          userId: user.id,
          status: 'PENDING',
          subtotal: totals.subtotal,
          deliveryFee: totals.deliveryFee,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
          couponId: coupon?.id,
          meals: {
            create: pricedMeals.map((meal) => ({
              date: new Date(meal.date),
              mealType: meal.mealType,
              deliverySlotId: meal.deliverySlotId,
              addressId: meal.addressId,
              isStandard: meal.isStandard,
              price: meal.price,
              instructions: meal.instructions,
              items: {
                create: meal.lineItems.map((li) => ({
                  menuItemId: li.menuItemId,
                  quantity: li.quantity,
                  priceAtBooking: li.unitPrice,
                  isExtra: li.isExtra,
                })),
              },
            })),
          },
        },
        include: { meals: true },
      });

      if (coupon) {
        await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      }

      return created;
    });

    const order = await createPaymentOrder(booking.id, totals.total);
    await prisma.payment.create({
      data: {
        bookingId: booking.id,
        provider: order.provider,
        providerOrderId: order.orderId,
        amount: totals.total,
        status: 'PENDING',
      },
    });

    return NextResponse.json({ booking, payment: order }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
