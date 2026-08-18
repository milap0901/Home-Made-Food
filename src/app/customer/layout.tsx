import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

const TABS = [
  { href: '/customer/dashboard', label: 'Dashboard' },
  { href: '/customer/book', label: 'Book Tiffin' },
  { href: '/customer/bookings', label: 'My Orders' },
  { href: '/customer/saved-meals', label: 'Saved Meals' },
  { href: '/customer/addresses', label: 'Addresses' },
  { href: '/customer/subscription', label: 'Subscription' },
  { href: '/customer/profile', label: 'Profile' },
];

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) redirect('/login?callbackUrl=/customer/dashboard');

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="mb-8 flex gap-2 overflow-x-auto border-b border-brown/10 pb-2" aria-label="Customer navigation">
        {TABS.map((tab) => (
          <Link key={tab.href} href={tab.href} className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-brown/70 hover:bg-brown/5">
            {tab.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
