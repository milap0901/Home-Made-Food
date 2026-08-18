'use client';

import { useState } from 'react';
import { useToast } from '@/components/toast';
import type { AddressLite } from '@/lib/booking-types';

interface Props {
  initial?: Partial<AddressLite> & { landmark?: string; instructions?: string; state?: string };
  addressId?: string;
  onSaved: (address: AddressLite) => void;
  onCancel: () => void;
}

export function AddressForm({ initial, addressId, onSaved, onCancel }: Props) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [serviceableMsg, setServiceableMsg] = useState('');

  async function checkPincode(pincode: string) {
    if (pincode.length < 4) return;
    const res = await fetch('/api/service-area', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pincode }),
    });
    const data = await res.json();
    setServiceableMsg(data.serviceable ? '' : data.message);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      label: form.get('label'),
      fullAddress: form.get('fullAddress'),
      area: form.get('area'),
      city: form.get('city'),
      state: form.get('state'),
      pincode: form.get('pincode'),
      landmark: form.get('landmark') || undefined,
      instructions: form.get('instructions') || undefined,
      isDefault: form.get('isDefault') === 'on',
    };

    try {
      const url = addressId ? `/api/addresses/${addressId}` : '/api/addresses';
      const res = await fetch(url, {
        method: addressId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast('Address saved.', 'success');
      onSaved(data.address);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address.', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-3">
      <div>
        <label className="label" htmlFor="label">Label</label>
        <input id="label" name="label" defaultValue={initial?.label} required className="input" placeholder="Home / Office" />
      </div>
      <div>
        <label className="label" htmlFor="fullAddress">Full Address</label>
        <input id="fullAddress" name="fullAddress" defaultValue={initial?.fullAddress} required className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="area">Area</label>
          <input id="area" name="area" defaultValue={initial?.area} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <input id="city" name="city" defaultValue={initial?.city} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="state">State</label>
          <input id="state" name="state" defaultValue={initial?.state} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="pincode">Pincode</label>
          <input
            id="pincode"
            name="pincode"
            defaultValue={initial?.pincode}
            required
            className="input"
            onChange={(e) => checkPincode(e.target.value)}
          />
        </div>
      </div>
      {serviceableMsg && <p className="text-sm text-red-600">{serviceableMsg}</p>}
      <div>
        <label className="label" htmlFor="landmark">Landmark (optional)</label>
        <input id="landmark" name="landmark" defaultValue={initial?.landmark} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="instructions">Delivery Instructions (optional)</label>
        <input id="instructions" name="instructions" defaultValue={initial?.instructions} className="input" placeholder="Ring the bell" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isDefault" defaultChecked={initial?.isDefault} />
        Set as default address
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving…' : 'Save Address'}</button>
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
