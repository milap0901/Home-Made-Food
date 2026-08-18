'use client';

import { useEffect, useState } from 'react';

interface Review { id: string; rating: number; comment: string | null; approved: boolean; user: { name: string; email: string } }

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);

  function load() {
    fetch('/api/admin/reviews').then((r) => r.json()).then((d) => setReviews(d.reviews));
  }
  useEffect(load, []);

  async function setApproved(id: string, approved: boolean) {
    await fetch(`/api/admin/reviews/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm('Delete this review?')) return;
    await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Reviews</h1>
      <div className="space-y-2">
        {reviews.map((r) => (
          <div key={r.id} className="card flex items-start justify-between gap-4">
            <div>
              <p className="text-saffron-dark">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
              <p className="text-sm text-brown/70">{r.comment}</p>
              <p className="mt-1 text-xs text-brown/50">{r.user.name} ({r.user.email})</p>
            </div>
            <div className="flex shrink-0 gap-2 text-sm">
              {!r.approved && <button onClick={() => setApproved(r.id, true)} className="btn-ghost text-leaf-dark">Approve</button>}
              {r.approved && <button onClick={() => setApproved(r.id, false)} className="btn-ghost">Unapprove</button>}
              <button onClick={() => remove(r.id)} className="btn-ghost text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
