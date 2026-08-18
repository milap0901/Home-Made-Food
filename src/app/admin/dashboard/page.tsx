'use client';

import { useEffect, useState } from 'react';

interface Stats {
  todayOrders: number; todayRevenue: number; lunchOrders: number; dinnerOrders: number;
  pending: number; preparing: number; outForDelivery: number; delivered: number; cancelled: number;
  tomorrowTotalMeals: number;
}

const CARDS: { key: keyof Stats; label: string; format?: (v: number) => string }[] = [
  { key: 'todayOrders', label: "Today's Orders" },
  { key: 'todayRevenue', label: "Today's Revenue", format: (v) => `₹${v.toFixed(2)}` },
  { key: 'lunchOrders', label: 'Lunch Orders' },
  { key: 'dinnerOrders', label: 'Dinner Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'outForDelivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled/Skipped' },
  { key: 'tomorrowTotalMeals', label: "Tomorrow's Total Meals" },
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch('/api/admin/dashboard').then((r) => r.json()).then(setStats);
  }, []);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Admin Dashboard</h1>
      {!stats ? (
        <p className="text-brown/50">Loading…</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CARDS.map((c) => (
            <div key={c.key} className="card">
              <p className="text-xs font-semibold uppercase text-brown/40">{c.label}</p>
              <p className="mt-1 text-2xl font-bold">{c.format ? c.format(stats[c.key]) : stats[c.key]}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
