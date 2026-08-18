import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'FAQ', description: 'Frequently asked questions about our tiffin service.' };

const FAQS = [
  { q: 'How far in advance can I book?', a: 'You can book any future date that is open for business, subject to the booking cutoff time for that meal.' },
  { q: 'What is the booking cutoff?', a: 'Lunch bookings close the previous evening; dinner bookings close earlier the same day. Exact times are shown during booking.' },
  { q: 'Can I change my food after booking?', a: 'Yes, as long as it is before the modification cutoff for that meal — usually the evening/afternoon before delivery.' },
  { q: 'Can I skip a day?', a: 'Yes, you can skip any upcoming meal before its cutoff time from your dashboard.' },
  { q: 'Do you deliver to my area?', a: 'We check your address against our serviceable areas during checkout — if it is not covered yet, we will let you know.' },
  { q: 'How do I pay?', a: 'Payments are processed securely via our payment gateway supporting UPI, cards, and net banking.' },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-3xl font-bold">Frequently Asked Questions</h1>
      <div className="space-y-4">
        {FAQS.map((item) => (
          <details key={item.q} className="card group">
            <summary className="cursor-pointer list-none font-semibold marker:content-none">
              {item.q}
            </summary>
            <p className="mt-2 text-sm text-brown/60">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
