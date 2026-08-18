'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Area { id: string; name: string; pincodes: string[]; deliveryCharge: string; active: boolean }

export default function AdminDeliveryAreasPage() {
  const { showToast } = useToast();
  const [areas, setAreas] = useState<Area[]>([]);
  const [name, setName] = useState('');
  const [pincodes, setPincodes] = useState('');
  const [charge, setCharge] = useState('0');

  function load() {
    fetch('/api/admin/delivery-areas').then((r) => r.json()).then((d) => setAreas(d.areas));
  }
  useEffect(load, []);

  async function create() {
    const res = await fetch('/api/admin/delivery-areas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pincodes: pincodes.split(',').map((p) => p.trim()).filter(Boolean), deliveryCharge: Number(charge), active: true }),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    setName(''); setPincodes(''); setCharge('0');
    showToast('Area added.', 'success');
    load();
  }

  async function toggle(area: Area) {
    if (area.active) {
      await fetch(`/api/admin/delivery-areas/${area.id}`, { method: 'DELETE' });
    } else {
      await fetch(`/api/admin/delivery-areas/${area.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: area.name, pincodes: area.pincodes, deliveryCharge: Number(area.deliveryCharge), active: true }),
      });
    }
    load();
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Delivery Areas</h1>
      <div className="card mb-6 flex flex-wrap items-end gap-3">
        <div><label className="label">Area Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label">Pincodes (comma-separated)</label><input className="input w-64" value={pincodes} onChange={(e) => setPincodes(e.target.value)} /></div>
        <div><label className="label">Delivery Charge (₹)</label><input type="number" className="input w-32" value={charge} onChange={(e) => setCharge(e.target.value)} /></div>
        <button onClick={create} className="btn-primary">Add Area</button>
      </div>

      <div className="space-y-2">
        {areas.map((area) => (
          <div key={area.id} className="card flex items-center justify-between">
            <div>
              <p className="font-semibold">{area.name}</p>
              <p className="text-xs text-brown/50">{area.pincodes.join(', ')} · ₹{area.deliveryCharge} delivery</p>
            </div>
            <button onClick={() => toggle(area)} className={`badge ${area.active ? 'bg-leaf/10 text-leaf-dark' : 'bg-gray-100 text-gray-600'}`}>
              {area.active ? 'Active' : 'Disabled'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
