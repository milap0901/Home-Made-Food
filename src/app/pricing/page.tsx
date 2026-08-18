import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = { title: 'Pricing', description: 'Daily, weekly and monthly tiffin plans.' };

export default async function PricingPage() {
  const plans = await prisma.mealPlan.findMany({ where: { active: true }, orderBy: { price: 'asc' } });
  const standard = await prisma.standardTiffin.findFirst({ where: { active: true } });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="mb-2 text-center text-3xl font-bold">Pricing & Plans</h1>
      <p className="mb-10 text-center text-brown/60">Pay per meal, or save more with a subscription plan.</p>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {standard && (
          <div className="card">
            <h2 className="mb-1 font-semibold">Pay Per Meal</h2>
            <p className="mb-4 text-sm text-brown/60">Standard Tiffin, booked as you go.</p>
            <p className="mb-4 text-3xl font-bold">₹{standard.price.toString()}<span className="text-sm font-normal text-brown/50"> /meal</span></p>
            <Link href="/customer/book" className="btn-primary w-full">Book Now</Link>
          </div>
        )}
        {plans.map((plan) => (
          <div key={plan.id} className="card">
            <h2 className="mb-1 font-semibold">{plan.name}</h2>
            <p className="mb-4 text-sm text-brown/60">{plan.numberOfMeals} meals · {plan.durationDays} days</p>
            <p className="mb-4 text-3xl font-bold">₹{plan.price.toString()}</p>
            <Link href="/customer/subscription" className="btn-secondary w-full">Choose Plan</Link>
          </div>
        ))}
      </div>

      <p className="mt-10 text-center text-sm text-brown/50">
        Prices include base food cost. Delivery charges (if any) apply based on your area and are shown at checkout.
      </p>
    </div>
  );
}
