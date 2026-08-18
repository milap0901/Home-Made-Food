import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { StatusBadge } from '@/components/status-badge';

export default async function BookingsPage() {
  const user = await requireUser();
  const bookings = await prisma.booking.findMany({
    where: { userId: user.id },
    include: { meals: true, payment: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">My Orders</h1>
      {bookings.length === 0 ? (
        <div className="card text-center">
          <p className="mb-3 text-brown/60">Your completed bookings will appear here.</p>
          <Link href="/customer/book" className="btn-primary">Pre-Book Tiffin</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Link key={b.id} href={`/customer/bookings/${b.id}`} className="card flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold">#{b.bookingNumber}</p>
                <p className="text-sm text-brown/60">{b.meals.length} meal{b.meals.length !== 1 ? 's' : ''} · ₹{b.total.toString()}</p>
              </div>
              <div className="flex gap-2">
                <StatusBadge status={b.status} />
                {b.payment && <StatusBadge status={b.payment.status} />}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
