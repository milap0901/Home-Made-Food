import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { dateOnly } from '@/server/business-rules';
import { StatusBadge } from '@/components/status-badge';

export default async function CustomerDashboardPage() {
  const user = await requireUser();
  const today = dateOnly(new Date());

  const upcoming = await prisma.bookingMeal.findMany({
    where: {
      booking: { userId: user.id, status: 'CONFIRMED' },
      date: { gte: today },
      status: { notIn: ['SKIPPED', 'CANCELLED', 'DELIVERED'] },
    },
    include: { deliverySlot: true, address: true },
    orderBy: [{ date: 'asc' }, { deliverySlot: { startTime: 'asc' } }],
    take: 10,
  });

  const next = upcoming[0];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Welcome back{user.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>

      {next ? (
        <div className="card mb-8 flex flex-col justify-between gap-4 border-2 border-saffron/40 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-saffron-dark">Next Tiffin</p>
            <p className="text-lg font-bold">
              {new Date(next.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })} · {next.mealType}
            </p>
            <p className="text-brown/60">{next.deliverySlot.startTime} - {next.deliverySlot.endTime} · {next.address.area}</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/customer/bookings/${next.bookingId}`} className="btn-secondary">View</Link>
          </div>
        </div>
      ) : (
        <div className="card mb-8 text-center">
          <p className="mb-3 text-brown/60">You don&apos;t have any upcoming tiffins.</p>
          <Link href="/customer/book" className="btn-primary">Pre-Book Tiffin</Link>
        </div>
      )}

      <h2 className="mb-4 text-lg font-bold">Upcoming Meals</h2>
      {upcoming.length === 0 ? (
        <p className="text-brown/60">No upcoming meals scheduled.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] table-auto border-collapse text-sm">
            <thead>
              <tr className="border-b border-brown/10 text-left text-brown/50">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Meal</th>
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((meal) => (
                <tr key={meal.id} className="border-b border-brown/5">
                  <td className="py-3 pr-4">{new Date(meal.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                  <td className="py-3 pr-4">{meal.mealType}</td>
                  <td className="py-3 pr-4">{meal.deliverySlot.startTime}-{meal.deliverySlot.endTime}</td>
                  <td className="py-3 pr-4"><StatusBadge status={meal.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
