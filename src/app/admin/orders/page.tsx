'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { StatusBadge } from '@/components/status-badge';

interface Booking {
  id: string; bookingNumber: string; status: string; total: string;
  user: { name: string; phone: string | null };
  meals: { id: string; date: string; mealType: string }[];
  payment: { status: string } | null;
}

export default function AdminOrdersPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filters, setFilters] = useState({ bookingNumber: '', phone: '', status: '', paymentStatus: '' });

  function load() {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    fetch(`/api/admin/bookings?${qs}`).then((r) => r.json()).then((d) => setBookings(d.bookings));
  }
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Orders</h1>

      <div className="card mb-6 flex flex-wrap items-end gap-3">
        <div><label className="label">Booking #</label><input className="input" value={filters.bookingNumber} onChange={(e) => setFilters({ ...filters, bookingNumber: e.target.value })} /></div>
        <div><label className="label">Phone</label><input className="input" value={filters.phone} onChange={(e) => setFilters({ ...filters, phone: e.target.value })} /></div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <button onClick={load} className="btn-secondary">Search</button>
      </div>

      <div className="space-y-2">
        {bookings.map((b) => (
          <Link key={b.id} href={`/admin/orders/${b.id}`} className="card flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold">#{b.bookingNumber} · {b.user.name} ({b.user.phone})</p>
              <p className="text-sm text-brown/60">{b.meals.length} meal(s) · ₹{b.total}</p>
            </div>
            <div className="flex gap-2">
              <StatusBadge status={b.status} />
              {b.payment && <StatusBadge status={b.payment.status} />}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
