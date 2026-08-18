'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Plan { id: string; name: string; price: string; numberOfMeals: number; durationDays: number; type: string }
interface Subscription {
  id: string; mealsRemaining: number; active: boolean; startDate: string; endDate: string;
  pausedFrom: string | null; pausedTo: string | null; mealPlan: Plan;
}

export default function SubscriptionPage() {
  const { showToast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [pauseRange, setPauseRange] = useState<Record<string, { from: string; to: string }>>({});

  function load() {
    fetch('/api/subscription').then((r) => r.json()).then((d) => { setPlans(d.plans); setSubs(d.subscriptions); });
  }
  useEffect(load, []);

  async function subscribe(planId: string) {
    const res = await fetch('/api/subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mealPlanId: planId, startDate: new Date().toISOString().slice(0, 10) }),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    showToast('Subscribed!', 'success');
    load();
  }

  async function pause(subId: string) {
    const range = pauseRange[subId];
    if (!range?.from || !range?.to) return showToast('Select a pause date range first.', 'error');
    const res = await fetch(`/api/subscription/${subId}/pause`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(range),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    showToast(`Paused. ${data.mealsSkipped} meal(s) skipped.`, 'success');
    load();
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Subscription</h1>

      {subs.length > 0 && (
        <div className="mb-8 space-y-3">
          <h2 className="text-lg font-bold">Active Plans</h2>
          {subs.map((s) => (
            <div key={s.id} className="card">
              <p className="font-semibold">{s.mealPlan.name}</p>
              <p className="text-sm text-brown/60">{s.mealsRemaining} meals remaining · valid until {new Date(s.endDate).toLocaleDateString('en-IN')}</p>
              {s.pausedFrom && <p className="text-sm text-brown/50">Paused: {new Date(s.pausedFrom).toLocaleDateString('en-IN')} - {new Date(s.pausedTo!).toLocaleDateString('en-IN')}</p>}
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <div>
                  <label className="label">Pause from</label>
                  <input type="date" className="input" onChange={(e) => setPauseRange((p) => ({ ...p, [s.id]: { ...p[s.id], from: e.target.value } }))} />
                </div>
                <div>
                  <label className="label">Pause to</label>
                  <input type="date" className="input" onChange={(e) => setPauseRange((p) => ({ ...p, [s.id]: { ...p[s.id], to: e.target.value } }))} />
                </div>
                <button onClick={() => pause(s.id)} className="btn-secondary">Pause Tiffin</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="mb-3 text-lg font-bold">Available Plans</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {plans.map((plan) => (
          <div key={plan.id} className="card">
            <p className="font-semibold">{plan.name}</p>
            <p className="text-sm text-brown/60">{plan.numberOfMeals} meals · {plan.durationDays} days</p>
            <p className="my-2 text-2xl font-bold">₹{plan.price}</p>
            <button onClick={() => subscribe(plan.id)} className="btn-primary w-full">Subscribe</button>
          </div>
        ))}
      </div>
    </div>
  );
}
