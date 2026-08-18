import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'How It Works', description: 'How our tiffin pre-booking works, step by step.' };

const STEPS = [
  { title: 'Choose Your Dates', desc: 'Pick one date, several dates, or a date range for future meals.' },
  { title: 'Choose Lunch or Dinner', desc: 'For each date, choose lunch, dinner, or skip the day entirely.' },
  { title: 'Customize Your Tiffin', desc: 'Pick our Standard Tiffin for speed, or customize every item.' },
  { title: 'Choose Delivery Time and Get It Delivered', desc: 'Select a delivery time slot and we take care of the rest.' },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="mb-10 text-center text-3xl font-bold">How It Works</h1>
      <div className="space-y-6">
        {STEPS.map((step, i) => (
          <div key={step.title} className="card flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-saffron text-lg font-bold text-white">
              {i + 1}
            </div>
            <div>
              <h2 className="font-semibold">{step.title}</h2>
              <p className="text-sm text-brown/60">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/customer/book" className="btn-primary">Start Booking</Link>
      </div>
    </div>
  );
}
