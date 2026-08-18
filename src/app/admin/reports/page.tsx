'use client';

import { useEffect, useState } from 'react';

interface Report {
  sales: { totalSales: number; totalOrders: number; completed: number; cancelled: number; skipped: number };
  food: { mostOrdered: { name: string; quantity: number }[] };
  customers: { newCustomers: number };
  delivery: { byArea: { area: string; count: number }[] };
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export default function AdminReportsPage() {
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(daysAgo(0));
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    fetch(`/api/admin/reports?from=${from}&to=${to}`).then((r) => r.json()).then(setReport);
  }, [from, to]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Reports</h1>
      <div className="mb-6 flex gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      </div>

      {report && (
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="card">
            <h2 className="mb-3 font-bold">Sales</h2>
            <p>Total Sales: <strong>₹{report.sales.totalSales.toFixed(2)}</strong></p>
            <p>Total Orders: {report.sales.totalOrders}</p>
            <p>Completed: {report.sales.completed} · Cancelled: {report.sales.cancelled} · Skipped: {report.sales.skipped}</p>
          </div>
          <div className="card">
            <h2 className="mb-3 font-bold">Customers</h2>
            <p>New Customers: {report.customers.newCustomers}</p>
          </div>
          <div className="card">
            <h2 className="mb-3 font-bold">Most Ordered Items</h2>
            <ul className="space-y-1 text-sm">
              {report.food.mostOrdered.map((i) => <li key={i.name} className="flex justify-between"><span>{i.name}</span><span>{i.quantity}</span></li>)}
            </ul>
          </div>
          <div className="card">
            <h2 className="mb-3 font-bold">Orders by Area</h2>
            <ul className="space-y-1 text-sm">
              {report.delivery.byArea.map((a) => <li key={a.area} className="flex justify-between"><span>{a.area}</span><span>{a.count}</span></li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
