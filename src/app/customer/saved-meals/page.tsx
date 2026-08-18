'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface SavedMeal {
  id: string;
  name: string;
  items: { id: string; quantity: number; menuItem: { id: string; name: string } }[];
}

export default function SavedMealsPage() {
  const { showToast } = useToast();
  const [meals, setMeals] = useState<SavedMeal[]>([]);
  const [loading, setLoading] = useState(true);

  function load() {
    fetch('/api/saved-meals').then((r) => r.json()).then((d) => { setMeals(d.savedMeals); setLoading(false); });
  }
  useEffect(load, []);

  async function rename(id: string, currentName: string) {
    const name = prompt('Rename saved meal', currentName);
    if (!name) return;
    const meal = meals.find((m) => m.id === id);
    if (!meal) return;
    const res = await fetch(`/api/saved-meals/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, items: meal.items.map((i) => ({ menuItemId: i.menuItem.id, quantity: i.quantity })) }),
    });
    if (!res.ok) return showToast('Failed to rename.', 'error');
    showToast('Renamed.', 'success');
    load();
  }

  async function remove(id: string) {
    if (!confirm('Delete this saved meal?')) return;
    const res = await fetch(`/api/saved-meals/${id}`, { method: 'DELETE' });
    if (!res.ok) return showToast('Failed to delete.', 'error');
    showToast('Deleted.', 'success');
    load();
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Saved Meals</h1>
      <p className="mb-6 text-sm text-brown/60">Save a customized tiffin during booking to reuse it quickly next time.</p>

      {loading ? (
        <p className="text-brown/50">Loading…</p>
      ) : meals.length === 0 ? (
        <p className="card text-center text-brown/60">You haven&apos;t saved a favorite tiffin yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {meals.map((meal) => (
            <div key={meal.id} className="card">
              <p className="mb-2 font-semibold">{meal.name}</p>
              <ul className="mb-3 text-sm text-brown/60">
                {meal.items.map((i) => <li key={i.id}>{i.quantity}× {i.menuItem.name}</li>)}
              </ul>
              <div className="flex gap-2 text-sm">
                <button onClick={() => rename(meal.id, meal.name)} className="btn-ghost">Rename</button>
                <button onClick={() => remove(meal.id)} className="btn-ghost text-red-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
