import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { StatusBadge } from '@/components/status-badge';

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const booking = await prisma.booking.findUnique({
    where: { id: params.id },
    include: {
      user: true,
      meals: { include: { deliverySlot: true, address: true, items: { include: { menuItem: true } } }, orderBy: { date: 'asc' } },
      payment: true,
      coupon: true,
    },
  });
  if (!booking) notFound();

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">#{booking.bookingNumber}</h1>
      <p className="mb-6 text-brown/60">{booking.user.name} · {booking.user.email} · {booking.user.phone}</p>

      <div className="mb-6 flex gap-2">
        <StatusBadge status={booking.status} />
        {booking.payment && <StatusBadge status={booking.payment.status} />}
      </div>

      <div className="space-y-3">
        {booking.meals.map((meal) => (
          <div key={meal.id} className="card">
            <div className="mb-1 flex items-center justify-between">
              <p className="font-semibold">
                {new Date(meal.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })} · {meal.mealType} · {meal.deliverySlot.startTime}-{meal.deliverySlot.endTime}
              </p>
              <StatusBadge status={meal.status} />
            </div>
            <p className="mb-2 text-sm text-brown/60">{meal.address.fullAddress}, {meal.address.area}</p>
            <ul className="text-sm text-brown/70">
              {meal.items.map((it) => <li key={it.id}>{it.quantity}× {it.menuItem.name}</li>)}
            </ul>
            <p className="mt-2 font-bold">₹{meal.price.toString()}</p>
          </div>
        ))}
      </div>

      <div className="card mt-6 space-y-1 text-sm">
        <div className="flex justify-between"><span>Subtotal</span><span>₹{booking.subtotal.toString()}</span></div>
        <div className="flex justify-between"><span>Delivery</span><span>₹{booking.deliveryFee.toString()}</span></div>
        <div className="flex justify-between"><span>Discount {booking.coupon ? `(${booking.coupon.code})` : ''}</span><span>-₹{booking.discount.toString()}</span></div>
        <div className="flex justify-between"><span>Tax</span><span>₹{booking.tax.toString()}</span></div>
        <div className="mt-2 flex justify-between border-t border-brown/10 pt-2 text-base font-bold"><span>Total</span><span>₹{booking.total.toString()}</span></div>
      </div>
    </div>
  );
}
