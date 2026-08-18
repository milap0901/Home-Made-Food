'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';
import { AddressForm } from '@/components/customer/address-form';
import type { AddressLite } from '@/lib/booking-types';

export default function AddressesPage() {
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState<AddressLite[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AddressLite | null>(null);
  const [loading, setLoading] = useState(true);

  function load() {
    fetch('/api/addresses').then((r) => r.json()).then((d) => { setAddresses(d.addresses); setLoading(false); });
  }
  useEffect(load, []);

  async function remove(id: string) {
    if (!confirm('Delete this address?')) return;
    const res = await fetch(`/api/addresses/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    showToast('Address deleted.', 'success');
    load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Addresses</h1>
        {!showForm && <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary">+ Add New Address</button>}
      </div>

      {showForm && (
        <div className="mb-6">
          <AddressForm
            initial={editing ?? undefined}
            addressId={editing?.id}
            onSaved={() => { setShowForm(false); load(); }}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {loading ? (
        <p className="text-brown/50">Loading…</p>
      ) : addresses.length === 0 ? (
        <p className="card text-center text-brown/60">You have no saved addresses yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="card">
              <div className="mb-2 flex items-center justify-between">
                <p className="font-semibold">{addr.label}</p>
                {addr.isDefault && <span className="badge bg-leaf/10 text-leaf-dark">Default</span>}
              </div>
              <p className="mb-3 text-sm text-brown/60">{addr.fullAddress}, {addr.area}, {addr.city} - {addr.pincode}</p>
              <div className="flex gap-2 text-sm">
                <button onClick={() => { setEditing(addr); setShowForm(true); }} className="btn-ghost">Edit</button>
                <button onClick={() => remove(addr.id)} className="btn-ghost text-red-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
