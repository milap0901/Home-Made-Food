import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'About Us', description: 'Learn about our homemade tiffin service.' };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">About Us</h1>
      <div className="space-y-4 text-brown/80">
        <p>
          We started this tiffin service with one goal: bring the taste and trust of home-cooked food to people who
          don&apos;t have the time to cook every day but still want fresh, hygienic meals — not restaurant food, not
          mass-produced factory meals.
        </p>
        <p>
          Every tiffin is prepared fresh in small batches, the same way you&apos;d cook at home — real dal, real
          sabji, fresh roti, and rice made to order for the day&apos;s bookings.
        </p>
        <p>
          Our pre-booking system exists so we can plan exactly what to cook and exactly when to deliver it, which
          means less waste, fresher food, and a delivery time that actually works for you.
        </p>
      </div>
    </div>
  );
}
