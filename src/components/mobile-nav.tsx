'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import clsx from 'clsx';

const ITEMS = [
  { href: '/', label: 'Home', icon: '🏠' },
  { href: '/menu', label: 'Menu', icon: '📋' },
  { href: '/customer/book', label: 'Book', icon: '🍱', primary: true },
  { href: '/customer/bookings', label: 'Orders', icon: '🧾' },
  { href: '/customer/profile', label: 'Profile', icon: '👤' },
];

export function MobileNav() {
  const pathname = usePathname();
  const { status } = useSession();

  if (pathname.startsWith('/admin')) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-brown/10 bg-white md:hidden"
      aria-label="Mobile navigation"
    >
      {ITEMS.map((item) => {
        const href = item.href.startsWith('/customer') && status !== 'authenticated' ? '/login' : item.href;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={href}
            className={clsx(
              'flex flex-1 flex-col items-center gap-0.5 py-2 text-xs',
              item.primary ? 'text-saffron-dark font-semibold' : active ? 'text-brown' : 'text-brown/50'
            )}
          >
            <span className="text-lg" aria-hidden="true">
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
