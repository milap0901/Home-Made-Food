'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';
import { StatusBadge } from '@/components/status-badge';

function today() {
  return new Date().toISOString().slice(0, 10);
}

interface Meal {
  id: string; mealType: string; status: string;
  address: { fullAddress: string; area: string };
  booking: { bookingNumber: string; user: { name: string; phone: string | null } };
  items: { quantity: number; menuItem: { name: string } }[];
}
interface SlotGroup { slot: { id: string; startTime: string; endTime: string }; meals: Meal[] }

const NEXT_STATUS: Record<string, string> = {
  SCHEDULED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
};

export default function AdminDeliveriesPage() {
  const { showToast } = useToast();
  const [date, setDate] = useState(today());
  const [groups, setGroups] = useState<SlotGroup[]>([]);

  function load() {
    fetch(`/api/admin/deliveries?date=${date}`).then((r) => r.json()).then((d) => setGroups(d.slotGroups ?? []));
  }
  useEffect(load, [date]);

  async function advanceStatus(mealId: string, current: string) {
    const next = NEXT_STATUS[current];
    if (!next) return;
    const res = await fetch(`/api/admin/deliveries/${mealId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) return showToast('Failed to update status.', 'error');
    load();
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Delivery Dashboard</h1>
      <div className="mb-6"><label className="label">Date</label><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>

      {groups.length === 0 ? (
        <p className="text-brown/50">No deliveries scheduled for this date.</p>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <div key={g.slot.id}>
              <h2 className="mb-2 font-bold">{g.slot.startTime} - {g.slot.endTime} · {g.meals.length} orders</h2>
              <div className="space-y-2">
                {g.meals.map((meal) => (
                  <div key={meal.id} className="card flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-semibold">{meal.booking.user.name} · {meal.booking.user.phone}</p>
                      <p className="text-sm text-brown/60">{meal.address.fullAddress}, {meal.address.area}</p>
                      <p className="text-xs text-brown/50">#{meal.booking.bookingNumber} · {meal.items.map((i) => `${i.quantity}× ${i.menuItem.name}`).join(', ')}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={meal.status} />
                      {NEXT_STATUS[meal.status] && (
                        <button onClick={() => advanceStatus(meal.id, meal.status)} className="btn-secondary text-xs">
                          Mark {NEXT_STATUS[meal.status].replace(/_/g, ' ')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
