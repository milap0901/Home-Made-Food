import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-brown/10 bg-brown text-cream/90">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <h3 className="mb-3 text-lg font-bold text-white">Homemade Tiffin</h3>
          <p className="text-sm text-cream/70">Fresh, hygienic homemade tiffins, pre-booked and delivered on your schedule.</p>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Explore</h4>
          <ul className="space-y-2 text-sm text-cream/70">
            <li><Link href="/menu">Menu</Link></li>
            <li><Link href="/pricing">Pricing</Link></li>
            <li><Link href="/how-it-works">How It Works</Link></li>
            <li><Link href="/faq">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Company</h4>
          <ul className="space-y-2 text-sm text-cream/70">
            <li><Link href="/about">About Us</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Get Started</h4>
          <ul className="space-y-2 text-sm text-cream/70">
            <li><Link href="/register">Create Account</Link></li>
            <li><Link href="/customer/book">Pre-Book Tiffin</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10 py-4 text-center text-xs text-cream/50">
        © {new Date().getFullYear()} Homemade Tiffin. All rights reserved.
      </div>
    </footer>
  );
}
