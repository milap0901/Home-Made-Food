import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = {
  title: 'Menu',
  description: 'Browse our homemade tiffin menu — roti, sabji, dal, rice, extras and more.',
};

export default async function MenuPage() {
  const categories = await prisma.menuCategory.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
    include: { items: { where: { active: true }, orderBy: { name: 'asc' } } },
  });
  const standard = await prisma.standardTiffin.findFirst({
    where: { active: true },
    include: { items: { include: { menuItem: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="mb-2 text-3xl font-bold">Our Menu</h1>
      <p className="mb-10 text-brown/60">Fresh, homemade items updated daily. Availability may vary by date.</p>

      {standard && (
        <div className="card mb-10 border-2 border-saffron/40">
          <h2 className="mb-2 text-xl font-bold text-saffron-dark">{standard.name}</h2>
          {standard.description && <p className="mb-3 text-brown/60">{standard.description}</p>}
          <ul className="mb-3 space-y-1 text-sm text-brown/80">
            {standard.items.map((i) => (
              <li key={i.id}>• {i.quantity > 1 ? `${i.quantity} ` : ''}{i.menuItem.name}</li>
            ))}
          </ul>
          <p className="text-lg font-bold">₹{standard.price.toString()}</p>
        </div>
      )}

      <div className="space-y-10">
        {categories.map((cat) => (
          <div key={cat.id}>
            <h2 className="mb-4 text-xl font-bold">{cat.name}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cat.items.map((item) => (
                <div key={item.id} className="card flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block h-3 w-3 rounded-sm border ${item.vegType === 'VEG' ? 'border-leaf-dark bg-leaf' : 'border-red-700 bg-red-600'}`}
                        aria-label={item.vegType === 'VEG' ? 'Vegetarian' : 'Non-vegetarian'}
                      />
                      <p className="font-semibold">{item.name}</p>
                    </div>
                    {item.description && <p className="mt-1 text-sm text-brown/60">{item.description}</p>}
                    {!item.available && <span className="badge mt-2 bg-red-100 text-red-700">Unavailable</span>}
                  </div>
                  <p className="whitespace-nowrap font-bold">₹{item.price.toString()}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Link href="/customer/book" className="btn-primary">Pre-Book Your Tiffin</Link>
      </div>
    </div>
  );
}
