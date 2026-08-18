'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Slot { id: string; mealType: 'LUNCH' | 'DINNER'; startTime: string; endTime: string; capacity: number; active: boolean }

const empty: { mealType: 'LUNCH' | 'DINNER'; startTime: string; endTime: string; capacity: number; active: boolean } = {
  mealType: 'LUNCH',
  startTime: '12:00',
  endTime: '12:30',
  capacity: 10,
  active: true,
};

export default function AdminDeliverySlotsPage() {
  const { showToast } = useToast();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [form, setForm] = useState(empty);

  function load() {
    fetch('/api/admin/delivery-slots').then((r) => r.json()).then((d) => setSlots(d.slots));
  }
  useEffect(load, []);

  async function create() {
    const res = await fetch('/api/admin/delivery-slots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    showToast('Slot created.', 'success');
    load();
  }

  async function toggle(slot: Slot) {
    if (slot.active) {
      await fetch(`/api/admin/delivery-slots/${slot.id}`, { method: 'DELETE' });
    } else {
      await fetch(`/api/admin/delivery-slots/${slot.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...slot, active: true }),
      });
    }
    load();
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Delivery Time Slots</h1>
      <div className="card mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Meal Type</label>
          <select className="input" value={form.mealType} onChange={(e) => setForm({ ...form, mealType: e.target.value as 'LUNCH' | 'DINNER' })}>
            <option value="LUNCH">Lunch</option>
            <option value="DINNER">Dinner</option>
          </select>
        </div>
        <div><label className="label">Start</label><input type="time" className="input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
        <div><label className="label">End</label><input type="time" className="input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
        <div><label className="label">Capacity</label><input type="number" className="input w-24" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></div>
        <button onClick={create} className="btn-primary">Add Slot</button>
      </div>

      <div className="space-y-2">
        {slots.map((slot) => (
          <div key={slot.id} className="card flex items-center justify-between">
            <div>
              <p className="font-semibold">{slot.mealType} · {slot.startTime}-{slot.endTime}</p>
              <p className="text-xs text-brown/50">Capacity: {slot.capacity}</p>
            </div>
            <button onClick={() => toggle(slot)} className={`badge ${slot.active ? 'bg-leaf/10 text-leaf-dark' : 'bg-gray-100 text-gray-600'}`}>
              {slot.active ? 'Active' : 'Disabled'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
