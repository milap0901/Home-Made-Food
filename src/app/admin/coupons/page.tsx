'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Coupon {
  id: string; code: string; discountType: 'PERCENTAGE' | 'FIXED'; discountValue: string;
  minOrderAmount: string; usageLimit: number | null; usedCount: number; active: boolean; expiresAt: string | null;
}

const empty: { code: string; discountType: 'PERCENTAGE' | 'FIXED'; discountValue: string; minOrderAmount: string; maxDiscount: string; expiresAt: string; usageLimit: string; active: boolean } = {
  code: '',
  discountType: 'PERCENTAGE',
  discountValue: '10',
  minOrderAmount: '0',
  maxDiscount: '',
  expiresAt: '',
  usageLimit: '',
  active: true,
};

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [form, setForm] = useState(empty);

  function load() {
    fetch('/api/admin/coupons').then((r) => r.json()).then((d) => setCoupons(d.coupons));
  }
  useEffect(load, []);

  async function create() {
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: form.code,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined,
        expiresAt: form.expiresAt || undefined,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
        active: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    setForm(empty);
    showToast('Coupon created.', 'success');
    load();
  }

  async function toggle(c: Coupon) {
    if (c.active) {
      await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
    } else {
      await fetch(`/api/admin/coupons/${c.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: c.code, discountType: c.discountType, discountValue: Number(c.discountValue), minOrderAmount: Number(c.minOrderAmount), usageLimit: c.usageLimit ?? undefined, active: true }),
      });
    }
    load();
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Coupons</h1>
      <div className="card mb-6 grid gap-3 sm:grid-cols-3">
        <div><label className="label">Code</label><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></div>
        <div>
          <label className="label">Type</label>
          <select className="input" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as 'PERCENTAGE' | 'FIXED' })}>
            <option value="PERCENTAGE">Percentage</option>
            <option value="FIXED">Fixed Amount</option>
          </select>
        </div>
        <div><label className="label">Value</label><input type="number" className="input" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} /></div>
        <div><label className="label">Min Order (₹)</label><input type="number" className="input" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} /></div>
        <div><label className="label">Max Discount (₹, optional)</label><input type="number" className="input" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} /></div>
        <div><label className="label">Usage Limit (optional)</label><input type="number" className="input" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} /></div>
        <div><label className="label">Expiry (optional)</label><input type="date" className="input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></div>
        <div className="flex items-end"><button onClick={create} className="btn-primary w-full">Create Coupon</button></div>
      </div>

      <div className="space-y-2">
        {coupons.map((c) => (
          <div key={c.id} className="card flex items-center justify-between">
            <div>
              <p className="font-semibold">{c.code} — {c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `₹${c.discountValue}`} off</p>
              <p className="text-xs text-brown/50">Used {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ''} · min order ₹{c.minOrderAmount}</p>
            </div>
            <button onClick={() => toggle(c)} className={`badge ${c.active ? 'bg-leaf/10 text-leaf-dark' : 'bg-gray-100 text-gray-600'}`}>{c.active ? 'Active' : 'Disabled'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
