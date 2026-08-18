'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Category { id: string; name: string; sortOrder: number; active: boolean; items: unknown[] }

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState(0);

  function load() {
    fetch('/api/admin/menu/categories').then((r) => r.json()).then((d) => setCategories(d.categories));
  }
  useEffect(load, []);

  async function create() {
    if (!name.trim()) return;
    const res = await fetch('/api/admin/menu/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, sortOrder, active: true }),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    setName('');
    showToast('Category created.', 'success');
    load();
  }

  async function toggleActive(cat: Category) {
    await fetch(`/api/admin/menu/categories/${cat.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cat.name, sortOrder: cat.sortOrder, active: !cat.active }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm('Delete this category?')) return;
    const res = await fetch(`/api/admin/menu/categories/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    load();
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Menu Categories</h1>
      <div className="card mb-6 flex flex-wrap items-end gap-2">
        <div>
          <label className="label">Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">Sort Order</label>
          <input type="number" className="input w-24" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <button onClick={create} className="btn-primary">Add Category</button>
      </div>

      <div className="space-y-2">
        {categories.map((cat) => (
          <div key={cat.id} className="card flex items-center justify-between">
            <div>
              <p className="font-semibold">{cat.name}</p>
              <p className="text-xs text-brown/50">{cat.items.length} items · order {cat.sortOrder}</p>
            </div>
            <div className="flex gap-2 text-sm">
              <button onClick={() => toggleActive(cat)} className="btn-ghost">{cat.active ? 'Disable' : 'Enable'}</button>
              <button onClick={() => remove(cat.id)} className="btn-ghost text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
