'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useSession, signOut } from 'next-auth/react';

const NAV_LINKS = [
  { href: '/menu', label: 'Menu' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-brown/10 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brown">
          <span aria-hidden="true">🍱</span>
          <span>Homemade Tiffin</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-brown/80 hover:text-saffron-dark">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {status === 'authenticated' ? (
            <>
              {session.user.role === 'ADMIN' ? (
                <Link href="/admin/dashboard" className="btn-ghost">
                  Admin
                </Link>
              ) : (
                <Link href="/customer/dashboard" className="btn-ghost">
                  Dashboard
                </Link>
              )}
              <button onClick={() => signOut({ callbackUrl: '/' })} className="btn-ghost">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className="btn-ghost">
              Login
            </Link>
          )}
          <Link href="/customer/book" className="btn-primary">
            Pre-Book Tiffin
          </Link>
        </div>

        <button
          className="p-2 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="block h-0.5 w-6 bg-brown" />
          <span className="mt-1.5 block h-0.5 w-6 bg-brown" />
          <span className="mt-1.5 block h-0.5 w-6 bg-brown" />
        </button>
      </div>

      {open && (
        <div className="border-t border-brown/10 bg-cream px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="py-1 text-brown/80">
                {link.label}
              </Link>
            ))}
            {status === 'authenticated' ? (
              <button onClick={() => signOut({ callbackUrl: '/' })} className="py-1 text-left text-brown/80">
                Sign out
              </button>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)} className="py-1 text-brown/80">
                Login
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
