'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

export default function ProfilePage() {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<{ name: string; email: string; phone: string | null } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/profile').then((r) => r.json()).then((d) => setProfile(d.profile));
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.get('name'), phone: form.get('phone') || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProfile(data.profile);
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setLoading(false);
    }
  }

  if (!profile) return <p className="text-brown/50">Loading…</p>;

  return (
    <div className="max-w-md">
      <h1 className="mb-6 text-2xl font-bold">Profile</h1>
      <form onSubmit={onSubmit} className="card space-y-4">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" defaultValue={profile.name} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" value={profile.email} disabled className="input opacity-60" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" name="phone" defaultValue={profile.phone ?? ''} className="input" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Saving…' : 'Save Changes'}</button>
      </form>
    </div>
  );
}
