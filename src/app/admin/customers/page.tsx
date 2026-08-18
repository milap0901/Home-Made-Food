'use client';

import { useEffect, useState } from 'react';

interface Customer {
  id: string; name: string; email: string; phone: string | null;
  totalBookings: number; totalSpending: number; activeSubscription: boolean; joinedAt: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    fetch('/api/admin/customers').then((r) => r.json()).then((d) => setCustomers(d.customers));
  }, []);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Customers</h1>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] table-auto border-collapse text-sm">
          <thead>
            <tr className="border-b border-brown/10 text-left text-brown/50">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Contact</th>
              <th className="py-2 pr-4">Bookings</th>
              <th className="py-2 pr-4">Total Spend</th>
              <th className="py-2 pr-4">Subscription</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-b border-brown/5">
                <td className="py-2 pr-4">{c.name}</td>
                <td className="py-2 pr-4">{c.email}<br /><span className="text-brown/50">{c.phone}</span></td>
                <td className="py-2 pr-4">{c.totalBookings}</td>
                <td className="py-2 pr-4">₹{c.totalSpending.toFixed(2)}</td>
                <td className="py-2 pr-4">{c.activeSubscription ? 'Active' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
