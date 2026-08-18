'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Settings {
  businessName: string; phone: string | null; email: string | null; address: string | null;
  currency: string; taxPercent: string; freeDeliveryThreshold: string; minOrderAmount: string;
  maxOrderAmount: string | null; lunchCutoffTime: string; dinnerCutoffTime: string;
  modifyCutoffHours: number; weeklyClosedDays: number[];
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/settings').then((r) => r.json()).then((d) => setSettings(d.settings));
  }, []);

  async function save() {
    if (!settings) return;
    setSaving(true);
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...settings,
        taxPercent: Number(settings.taxPercent),
        freeDeliveryThreshold: Number(settings.freeDeliveryThreshold),
        minOrderAmount: Number(settings.minOrderAmount),
        maxOrderAmount: settings.maxOrderAmount ? Number(settings.maxOrderAmount) : undefined,
        email: settings.email ?? '',
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) return showToast(data.error, 'error');
    showToast('Settings saved.', 'success');
  }

  function toggleDay(day: number) {
    if (!settings) return;
    const days = settings.weeklyClosedDays.includes(day)
      ? settings.weeklyClosedDays.filter((d) => d !== day)
      : [...settings.weeklyClosedDays, day];
    setSettings({ ...settings, weeklyClosedDays: days });
  }

  if (!settings) return <p className="text-brown/50">Loading…</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold">Business Settings</h1>
      <div className="card space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Business Name</label><input className="input" value={settings.businessName} onChange={(e) => setSettings({ ...settings, businessName: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={settings.phone ?? ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" value={settings.email ?? ''} onChange={(e) => setSettings({ ...settings, email: e.target.value })} /></div>
          <div><label className="label">Address</label><input className="input" value={settings.address ?? ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></div>
          <div><label className="label">Tax %</label><input type="number" className="input" value={settings.taxPercent} onChange={(e) => setSettings({ ...settings, taxPercent: e.target.value })} /></div>
          <div><label className="label">Free Delivery Above (₹)</label><input type="number" className="input" value={settings.freeDeliveryThreshold} onChange={(e) => setSettings({ ...settings, freeDeliveryThreshold: e.target.value })} /></div>
          <div><label className="label">Minimum Order (₹)</label><input type="number" className="input" value={settings.minOrderAmount} onChange={(e) => setSettings({ ...settings, minOrderAmount: e.target.value })} /></div>
          <div><label className="label">Maximum Order (₹, optional)</label><input type="number" className="input" value={settings.maxOrderAmount ?? ''} onChange={(e) => setSettings({ ...settings, maxOrderAmount: e.target.value })} /></div>
          <div><label className="label">Lunch Booking Cutoff (prev. day)</label><input type="time" className="input" value={settings.lunchCutoffTime} onChange={(e) => setSettings({ ...settings, lunchCutoffTime: e.target.value })} /></div>
          <div><label className="label">Dinner Booking Cutoff (same day)</label><input type="time" className="input" value={settings.dinnerCutoffTime} onChange={(e) => setSettings({ ...settings, dinnerCutoffTime: e.target.value })} /></div>
        </div>

        <div>
          <label className="label">Weekly Closed Days</label>
          <div className="flex gap-2">
            {DAYS.map((d, i) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(i)}
                className={`rounded-lg border px-3 py-1.5 text-sm ${settings.weeklyClosedDays.includes(i) ? 'border-2 border-red-500 bg-red-50 text-red-700' : 'border-brown/15'}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save Settings'}</button>
      </div>
    </div>
  );
}
