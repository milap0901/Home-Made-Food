'use client';

import { useEffect, useState } from 'react';

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

interface KitchenData {
  totalMeals: number;
  itemTotals: { name: string; quantity: number }[];
  slotTotals: { slot: string; mealType: string; orders: number }[];
}

export default function AdminKitchenPage() {
  const [date, setDate] = useState(tomorrow());
  const [mealType, setMealType] = useState<'' | 'LUNCH' | 'DINNER'>('');
  const [data, setData] = useState<KitchenData | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams({ date, ...(mealType ? { mealType } : {}) });
    fetch(`/api/admin/kitchen?${qs}`).then((r) => r.json()).then(setData);
  }, [date, mealType]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Kitchen Dashboard</h1>
      <div className="mb-6 flex flex-wrap gap-3">
        <div><label className="label">Date</label><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div>
          <label className="label">Meal Type</label>
          <select className="input" value={mealType} onChange={(e) => setMealType(e.target.value as '' | 'LUNCH' | 'DINNER')}>
            <option value="">All</option>
            <option value="LUNCH">Lunch</option>
            <option value="DINNER">Dinner</option>
          </select>
        </div>
      </div>

      {data && (
        <>
          <p className="mb-4 text-lg font-semibold">Total Meals to Prepare: {data.totalMeals}</p>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="card">
              <h2 className="mb-3 font-bold">Food Quantities Required</h2>
              {data.itemTotals.length === 0 ? (
                <p className="text-sm text-brown/50">No confirmed orders for this date.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {data.itemTotals.map((i) => (
                    <li key={i.name} className="flex justify-between border-b border-brown/5 py-1">
                      <span>{i.name}</span><span className="font-semibold">{i.quantity}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <h2 className="mb-3 font-bold">Orders by Time Slot</h2>
              {data.slotTotals.length === 0 ? (
                <p className="text-sm text-brown/50">No confirmed orders for this date.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {data.slotTotals.map((s) => (
                    <li key={s.slot + s.mealType} className="flex justify-between border-b border-brown/5 py-1">
                      <span>{s.mealType} · {s.slot}</span><span className="font-semibold">{s.orders} orders</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
