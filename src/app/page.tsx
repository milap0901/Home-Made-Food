import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { dateOnly } from '@/server/business-rules';

async function getHomeData() {
  const today = dateOnly(new Date());
  const [categories, standardTiffin, areas, reviews] = await Promise.all([
    prisma.menuCategory.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      include: { items: { where: { active: true, isExtra: false }, take: 4 } },
      take: 4,
    }),
    prisma.standardTiffin.findFirst({ where: { active: true } }),
    prisma.deliveryArea.findMany({ where: { active: true } }),
    prisma.review.findMany({ where: { approved: true }, include: { user: { select: { name: true } } }, take: 3, orderBy: { createdAt: 'desc' } }),
  ]);

  const todaysMenu = await prisma.dailyMenu.findMany({
    where: { date: today },
    include: { items: { include: { menuItem: true } } },
  });

  return { categories, standardTiffin, areas, reviews, todaysMenu };
}

const STEPS = [
  { title: 'Choose Your Dates', desc: 'Pick single days, a range, or multiple future dates in one go.', icon: '📅' },
  { title: 'Choose Lunch or Dinner', desc: 'Different meal types for different days — fully flexible.', icon: '🍽️' },
  { title: 'Customize Your Tiffin', desc: 'Go with Standard Tiffin or build your own from the daily menu.', icon: '🧑‍🍳' },
  { title: 'Choose Delivery Time', desc: 'Pick a delivery time slot and get it delivered fresh.', icon: '⏰' },
];

const WHY_US = [
  { title: 'Homemade, Not Factory-Made', desc: 'Every tiffin is cooked fresh like home food, not mass-produced.' },
  { title: 'You Choose the Time', desc: 'Delivery time slots that fit your schedule, every single day.' },
  { title: 'Hygienic & Consistent', desc: 'Clean kitchen practices and consistent quality you can trust.' },
  { title: 'Flexible Booking', desc: 'Skip a day, modify your meal, or pause anytime before cutoff.' },
];

export default async function HomePage() {
  const { categories, standardTiffin, areas, reviews, todaysMenu } = await getHomeData();

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-b from-saffron-light/30 to-cream px-4 py-16 sm:py-24">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 text-center">
          <span className="badge bg-leaf/10 text-leaf-dark">Now taking pre-bookings</span>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight text-brown sm:text-5xl">
            Homemade Food, Delivered When You Need It
          </h1>
          <p className="max-w-xl text-lg text-brown/70">
            Fresh, hygienic and homemade tiffins prepared with care and delivered to your preferred time slot.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/customer/book" className="btn-primary">Pre-Book Your Tiffin</Link>
            <Link href="/menu" className="btn-secondary">View Menu</Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-10 text-center text-3xl font-bold">How It Works</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <div key={step.title} className="card text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-saffron/10 text-2xl">
                {step.icon}
              </div>
              <p className="mb-1 text-xs font-semibold text-saffron-dark">STEP {i + 1}</p>
              <h3 className="mb-1 font-semibold">{step.title}</h3>
              <p className="text-sm text-brown/60">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Today's Menu */}
      <section className="bg-white/60 px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-10 text-center text-3xl font-bold">Today&apos;s Menu</h2>
          {todaysMenu.length === 0 ? (
            <p className="text-center text-brown/60">Today&apos;s menu will be published shortly. Meanwhile, browse our full menu.</p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {todaysMenu.map((dm) => (
                <div key={dm.id} className="card">
                  <h3 className="mb-3 font-semibold text-saffron-dark">{dm.mealType === 'LUNCH' ? '☀️ Lunch' : '🌙 Dinner'}</h3>
                  <ul className="space-y-1 text-sm text-brown/80">
                    {dm.items.map((i) => (
                      <li key={i.id}>• {i.menuItem.name}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Popular Tiffins */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-10 text-center text-3xl font-bold">Popular Tiffins</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {standardTiffin && (
            <div className="card border-2 border-saffron/40">
              <span className="badge mb-2 bg-saffron/10 text-saffron-dark">Most Popular</span>
              <h3 className="font-semibold">{standardTiffin.name}</h3>
              <p className="mt-1 text-lg font-bold text-brown">₹{standardTiffin.price.toString()}</p>
            </div>
          )}
          {categories.map((cat) => (
            <div key={cat.id} className="card">
              <h3 className="mb-2 font-semibold">{cat.name}</h3>
              <ul className="space-y-1 text-sm text-brown/60">
                {cat.items.map((it) => (
                  <li key={it.id}>{it.name}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="bg-leaf/5 px-4 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-4 text-3xl font-bold">Simple, Transparent Pricing</h2>
          <p className="mb-6 text-brown/70">Pay per meal, or save with weekly and monthly plans.</p>
          <Link href="/pricing" className="btn-secondary">See Pricing Plans</Link>
        </div>
      </section>

      {/* Why choose us */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-10 text-center text-3xl font-bold">Why Choose Us</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_US.map((item) => (
            <div key={item.title} className="card">
              <h3 className="mb-1 font-semibold text-leaf-dark">{item.title}</h3>
              <p className="text-sm text-brown/60">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Service areas */}
      <section className="bg-white/60 px-4 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-6 text-3xl font-bold">Service Areas</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {areas.map((a) => (
              <span key={a.id} className="badge bg-brown/5 text-brown">{a.name}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="mb-10 text-center text-3xl font-bold">Customer Reviews</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {reviews.map((r) => (
              <div key={r.id} className="card">
                <p className="mb-2 text-saffron-dark">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
                <p className="mb-3 text-sm text-brown/70">&quot;{r.comment}&quot;</p>
                <p className="text-sm font-semibold">— {r.user.name}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Contact CTA */}
      <section className="px-4 py-16">
        <div className="card mx-auto flex max-w-4xl flex-col items-center gap-4 text-center">
          <h2 className="text-2xl font-bold">Have Questions?</h2>
          <p className="text-brown/60">Check our FAQ or reach out — we&apos;re happy to help.</p>
          <div className="flex gap-3">
            <Link href="/faq" className="btn-secondary">Read FAQ</Link>
            <Link href="/contact" className="btn-primary">Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
