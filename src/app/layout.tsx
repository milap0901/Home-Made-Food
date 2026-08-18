import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileNav } from '@/components/mobile-nav';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  title: {
    default: 'Homemade Tiffin | Fresh Homemade Food, Delivered On Time',
    template: '%s | Homemade Tiffin',
  },
  description:
    'Pre-book fresh, homemade tiffins for lunch and dinner. Choose your dates, delivery time slot, and food — cooked with care and delivered on time.',
  openGraph: {
    title: 'Homemade Tiffin',
    description: 'Fresh, hygienic and homemade tiffins delivered to your preferred time slot.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-cream font-sans text-brown antialiased">
        <Providers>
          <SiteHeader />
          <main className="flex-1 pb-16 md:pb-0">{children}</main>
          <SiteFooter />
          <MobileNav />
        </Providers>
      </body>
    </html>
  );
}
