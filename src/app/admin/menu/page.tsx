'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Category { id: string; name: string }
interface Item {
  id: string; name: string; description: string | null; categoryId: string; price: string;
  imageUrl: string | null; vegType: 'VEG' | 'NON_VEG'; available: boolean; active: boolean; isExtra: boolean;
  category: Category;
}

interface ItemForm {
  id: string; name: string; description: string; categoryId: string; price: string; imageUrl: string;
  vegType: 'VEG' | 'NON_VEG'; available: boolean; active: boolean; isExtra: boolean;
}

const emptyForm: ItemForm = { id: '', name: '', description: '', categoryId: '', price: '', imageUrl: '', vegType: 'VEG', available: true, active: true, isExtra: false };

export default function AdminMenuItemsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  function load() {
    fetch('/api/admin/menu/items').then((r) => r.json()).then((d) => setItems(d.items));
    fetch('/api/admin/menu/categories').then((r) => r.json()).then((d) => setCategories(d.categories));
  }
  useEffect(load, []);

  async function save() {
    const payload = {
      name: form.name,
      description: form.description || undefined,
      categoryId: form.categoryId,
      price: Number(form.price),
      imageUrl: form.imageUrl || undefined,
      vegType: form.vegType,
      available: form.available,
      active: form.active,
      isExtra: form.isExtra,
    };
    const url = form.id ? `/api/admin/menu/items/${form.id}` : '/api/admin/menu/items';
    const res = await fetch(url, {
      method: form.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    showToast('Saved.', 'success');
    setForm(emptyForm);
    setShowForm(false);
    load();
  }

  async function toggle(item: Item, field: 'available' | 'active') {
    await fetch(`/api/admin/menu/items/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: item.name,
        description: item.description ?? undefined,
        categoryId: item.categoryId,
        price: Number(item.price),
        imageUrl: item.imageUrl ?? undefined,
        vegType: item.vegType,
        available: item.available,
        active: item.active,
        isExtra: item.isExtra,
        [field]: !item[field],
      }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm('Delete this item?')) return;
    await fetch(`/api/admin/menu/items/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Menu Items</h1>
        <button onClick={() => { setForm(emptyForm); setShowForm(true); }} className="btn-primary">+ Add Item</button>
      </div>

      {showForm && (
        <div className="card mb-6 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Select…</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label">Price (₹)</label><input type="number" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div>
              <label className="label">Veg / Non-Veg</label>
              <select className="input" value={form.vegType} onChange={(e) => setForm({ ...form, vegType: e.target.value as 'VEG' | 'NON_VEG' })}>
                <option value="VEG">Veg</option>
                <option value="NON_VEG">Non-Veg</option>
              </select>
            </div>
            <div className="sm:col-span-2"><label className="label">Description</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label">Image URL</label><input className="input" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isExtra} onChange={(e) => setForm({ ...form, isExtra: e.target.checked })} /> This is an Extra item</label>
          <div className="flex gap-2">
            <button onClick={save} className="btn-primary">Save</button>
            <button onClick={() => setShowForm(false)} className="btn-ghost">Cancel</button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] table-auto border-collapse text-sm">
          <thead>
            <tr className="border-b border-brown/10 text-left text-brown/50">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Category</th>
              <th className="py-2 pr-4">Price</th>
              <th className="py-2 pr-4">Available</th>
              <th className="py-2 pr-4">Active</th>
              <th className="py-2 pr-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-brown/5">
                <td className="py-2 pr-4">{item.name}{item.isExtra && <span className="badge ml-2 bg-brown/5">extra</span>}</td>
                <td className="py-2 pr-4">{item.category?.name}</td>
                <td className="py-2 pr-4">₹{item.price}</td>
                <td className="py-2 pr-4"><button onClick={() => toggle(item, 'available')} className={`badge ${item.available ? 'bg-leaf/10 text-leaf-dark' : 'bg-red-100 text-red-700'}`}>{item.available ? 'Yes' : 'No'}</button></td>
                <td className="py-2 pr-4"><button onClick={() => toggle(item, 'active')} className={`badge ${item.active ? 'bg-leaf/10 text-leaf-dark' : 'bg-gray-100 text-gray-600'}`}>{item.active ? 'Yes' : 'No'}</button></td>
                <td className="py-2 pr-4 space-x-2">
                  <button
                    onClick={() => {
                      setForm({ id: item.id, name: item.name, description: item.description ?? '', categoryId: item.categoryId, price: item.price, imageUrl: item.imageUrl ?? '', vegType: item.vegType, available: item.available, active: item.active, isExtra: item.isExtra });
                      setShowForm(true);
                    }}
                    className="btn-ghost"
                  >
                    Edit
                  </button>
                  <button onClick={() => remove(item.id)} className="btn-ghost text-red-600">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
