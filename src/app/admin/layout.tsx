import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/customers', label: 'Customers' },
  { href: '/admin/menu', label: 'Menu' },
  { href: '/admin/menu/categories', label: 'Categories' },
  { href: '/admin/daily-menu', label: 'Daily Menu' },
  { href: '/admin/delivery-slots', label: 'Delivery Slots' },
  { href: '/admin/delivery-areas', label: 'Delivery Areas' },
  { href: '/admin/kitchen', label: 'Kitchen' },
  { href: '/admin/deliveries', label: 'Deliveries' },
  { href: '/admin/coupons', label: 'Coupons' },
  { href: '/admin/reviews', label: 'Reviews' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/settings', label: 'Settings' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) redirect('/login?callbackUrl=/admin/dashboard');
  if (session.user.role !== 'ADMIN') redirect('/');

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-7xl gap-6 px-4 py-6">
      <aside className="hidden w-56 shrink-0 md:block">
        <p className="mb-4 px-2 text-xs font-bold uppercase tracking-wide text-brown/40">Admin Panel</p>
        <nav className="flex flex-col gap-1" aria-label="Admin navigation">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-sm font-medium text-brown/70 hover:bg-brown/5">
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <nav className="mb-4 flex gap-2 overflow-x-auto md:hidden" aria-label="Admin navigation mobile">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap rounded-full bg-brown/5 px-3 py-1.5 text-xs font-medium">
              {item.label}
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </div>
  );
}
