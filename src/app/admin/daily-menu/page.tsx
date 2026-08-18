'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';

interface Category { id: string; name: string; items: { id: string; name: string; active: boolean }[] }

function next14Days() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export default function AdminDailyMenuPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [date, setDate] = useState(next14Days()[0]);
  const [mealType, setMealType] = useState<'LUNCH' | 'DINNER'>('LUNCH');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/admin/menu/items').then((r) => r.json()).then((d) => {
      const grouped = new Map<string, Category>();
      for (const item of d.items) {
        if (!grouped.has(item.categoryId)) grouped.set(item.categoryId, { id: item.categoryId, name: item.category.name, items: [] });
        grouped.get(item.categoryId)!.items.push(item);
      }
      setCategories([...grouped.values()]);
    });
  }, []);

  useEffect(() => {
    fetch(`/api/admin/daily-menu?from=${date}&to=${date}`).then((r) => r.json()).then((d) => {
      const existing = d.dailyMenus.find((dm: { mealType: string }) => dm.mealType === mealType);
      setSelectedIds(existing ? existing.items.map((i: { menuItemId: string }) => i.menuItemId) : []);
    });
  }, [date, mealType]);

  function toggle(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }

  async function save() {
    const res = await fetch('/api/admin/daily-menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, mealType, menuItemIds: selectedIds }),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error, 'error');
    showToast('Daily menu saved.', 'success');
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Daily Menu</h1>
      <div className="mb-6 flex flex-wrap gap-3">
        <div>
          <label className="label">Date</label>
          <select className="input" value={date} onChange={(e) => setDate(e.target.value)}>
            {next14Days().map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Meal Type</label>
          <select className="input" value={mealType} onChange={(e) => setMealType(e.target.value as 'LUNCH' | 'DINNER')}>
            <option value="LUNCH">Lunch</option>
            <option value="DINNER">Dinner</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {categories.map((cat) => (
          <div key={cat.id} className="card">
            <p className="mb-2 font-semibold">{cat.name}</p>
            <div className="flex flex-wrap gap-2">
              {cat.items.filter((i) => i.active).map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggle(item.id)}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${selectedIds.includes(item.id) ? 'border-2 border-saffron bg-saffron/5' : 'border-brown/15'}`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button onClick={save} className="btn-primary mt-6">Save Daily Menu</button>
    </div>
  );
}
