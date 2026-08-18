import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { StatusBadge } from '@/components/status-badge';
import { MealActions } from '@/components/customer/meal-actions';

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { confirmed?: string };
}) {
  const user = await requireUser();
  const booking = await prisma.booking.findUnique({
    where: { id: params.id },
    include: {
      meals: { include: { deliverySlot: true, address: true, items: { include: { menuItem: true } } }, orderBy: { date: 'asc' } },
      payment: true,
    },
  });
  if (!booking || booking.userId !== user.id) notFound();

  return (
    <div>
      {searchParams.confirmed && (
        <div className="card mb-6 border-2 border-leaf bg-leaf/5 text-center">
          <h2 className="mb-1 text-xl font-bold text-leaf-dark">Booking Confirmed!</h2>
          <p className="text-sm text-brown/60">Booking ID: #{booking.bookingNumber} · {booking.meals.length} meals · ₹{booking.total.toString()}</p>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">#{booking.bookingNumber}</h1>
        <div className="flex gap-2">
          <StatusBadge status={booking.status} />
          {booking.payment && <StatusBadge status={booking.payment.status} />}
        </div>
      </div>

      <div className="space-y-4">
        {booking.meals.map((meal) => (
          <div key={meal.id} className="card">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">
                  {new Date(meal.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })} · {meal.mealType}
                </p>
                <p className="text-sm text-brown/60">{meal.deliverySlot.startTime}-{meal.deliverySlot.endTime} · {meal.address.area}</p>
              </div>
              <StatusBadge status={meal.status} />
            </div>
            <ul className="mb-3 text-sm text-brown/70">
              {meal.items.map((it) => (
                <li key={it.id}>{it.quantity}× {it.menuItem.name}{it.isExtra ? ' (extra)' : ''}</li>
              ))}
            </ul>
            <div className="flex items-center justify-between">
              <p className="font-bold">₹{meal.price.toString()}</p>
              <MealActions bookingId={booking.id} meal={{ id: meal.id, date: meal.date.toISOString(), mealType: meal.mealType, status: meal.status, deliverySlotId: meal.deliverySlotId }} />
            </div>
          </div>
        ))}
      </div>

      <div className="card mt-6 space-y-1 text-sm">
        <div className="flex justify-between"><span>Subtotal</span><span>₹{booking.subtotal.toString()}</span></div>
        <div className="flex justify-between"><span>Delivery</span><span>₹{booking.deliveryFee.toString()}</span></div>
        <div className="flex justify-between"><span>Discount</span><span>-₹{booking.discount.toString()}</span></div>
        <div className="flex justify-between"><span>Tax</span><span>₹{booking.tax.toString()}</span></div>
        <div className="mt-2 flex justify-between border-t border-brown/10 pt-2 text-base font-bold"><span>Total</span><span>₹{booking.total.toString()}</span></div>
      </div>
    </div>
  );
}
