'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/toast';

interface Props {
  bookingId: string;
  meal: { id: string; date: string; mealType: 'LUNCH' | 'DINNER'; status: string; deliverySlotId: string };
}

export function MealActions({ bookingId, meal }: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showSlots, setShowSlots] = useState(false);
  const [slots, setSlots] = useState<{ id: string; startTime: string; endTime: string; availability: { available: number } | null }[]>([]);

  if (meal.status !== 'SCHEDULED') return null;

  async function skipMeal() {
    if (!confirm('Skip this meal? This cannot be undone.')) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/meals/${meal.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast('Meal skipped.', 'success');
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not skip meal.', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function openSlots() {
    const res = await fetch(`/api/slots?date=${meal.date.slice(0, 10)}&mealType=${meal.mealType}`);
    const data = await res.json();
    setSlots(data.slots);
    setShowSlots(true);
  }

  async function changeSlot(deliverySlotId: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/meals/${meal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliverySlotId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast('Delivery time updated.', 'success');
      setShowSlots(false);
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not modify meal.', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex gap-2">
      <button onClick={openSlots} disabled={loading} className="btn-ghost text-sm">Modify</button>
      <button onClick={skipMeal} disabled={loading} className="btn-ghost text-sm text-red-600">Skip Meal</button>

      {showSlots && (
        <div className="absolute right-0 top-full z-10 mt-2 w-72 rounded-xl border border-brown/10 bg-white p-3 shadow-soft">
          <p className="mb-2 text-sm font-semibold">Choose new delivery time</p>
          <div className="grid grid-cols-2 gap-2">
            {slots.map((slot) => {
              const full = slot.availability && slot.availability.available <= 0 && slot.id !== meal.deliverySlotId;
              return (
                <button
                  key={slot.id}
                  disabled={!!full}
                  onClick={() => changeSlot(slot.id)}
                  className={`rounded-lg border px-2 py-1.5 text-xs ${full ? 'opacity-40' : ''} ${slot.id === meal.deliverySlotId ? 'border-2 border-saffron' : 'border-brown/15'}`}
                >
                  {slot.startTime}-{slot.endTime}
                </button>
              );
            })}
          </div>
          <button onClick={() => setShowSlots(false)} className="btn-ghost mt-2 w-full text-xs">Close</button>
        </div>
      )}
    </div>
  );
}
