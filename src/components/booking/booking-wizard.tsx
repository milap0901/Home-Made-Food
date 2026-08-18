'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/toast';
import type { CategoryLite, SlotLite, AddressLite, MealDraft } from '@/lib/booking-types';
import { mealSlotId } from '@/lib/booking-types';
import { AddressForm } from '@/components/customer/address-form';

const STEPS = ['Dates', 'Meals', 'Time', 'Food', 'Address', 'Review', 'Payment'] as const;

interface CalendarDay {
  date: string;
  open: boolean;
  reason?: string;
  lunchBookable: boolean;
  dinnerBookable: boolean;
}

function fmtDate(iso: string) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function BookingWizard() {
  const router = useRouter();
  const { showToast } = useToast();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  // Step 1: dates
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);

  // Step 2: per-date lunch/dinner selection -> meal slots
  const [mealSelections, setMealSelections] = useState<Record<string, { lunch: boolean; dinner: boolean }>>({});

  // Step 3+4: per-meal drafts
  const [drafts, setDrafts] = useState<Record<string, MealDraft>>({});
  const [slotsCache, setSlotsCache] = useState<Record<string, SlotLite[]>>({}); // key: date__mealType

  // Menu
  const [categories, setCategories] = useState<CategoryLite[]>([]);
  const [standardTiffin, setStandardTiffin] = useState<{ id: string; name: string; price: string } | null>(null);

  // Step 5: address
  const [addresses, setAddresses] = useState<AddressLite[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [showAddAddress, setShowAddAddress] = useState(false);

  // Step 6: coupon
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState<number | null>(null);
  const [couponError, setCouponError] = useState('');
  const [savedMeals, setSavedMeals] = useState<{ id: string; name: string; items: { menuItemId: string; quantity: number }[] }[]>([]);

  useEffect(() => {
    fetch('/api/saved-meals').then((r) => r.json()).then((d) =>
      setSavedMeals(
        (d.savedMeals ?? []).map((m: { id: string; name: string; items: { menuItem: { id: string }; quantity: number }[] }) => ({
          id: m.id,
          name: m.name,
          items: m.items.map((i) => ({ menuItemId: i.menuItem.id, quantity: i.quantity })),
        }))
      )
    );
  }, []);

  useEffect(() => {
    fetch('/api/calendar').then((r) => r.json()).then((d) => setCalendarDays(d.days));
    fetch('/api/menu').then((r) => r.json()).then((d) => {
      setCategories(d.categories);
      setStandardTiffin(d.standardTiffin);
    });
    fetch('/api/addresses').then((r) => r.json()).then((d) => {
      setAddresses(d.addresses);
      const def = d.addresses.find((a: AddressLite) => a.isDefault) ?? d.addresses[0];
      if (def) setSelectedAddressId(def.id);
    });
  }, []);

  const mealKeys = useMemo(() => {
    const keys: { date: string; mealType: 'LUNCH' | 'DINNER' }[] = [];
    for (const date of selectedDates) {
      const sel = mealSelections[date];
      if (sel?.lunch) keys.push({ date, mealType: 'LUNCH' });
      if (sel?.dinner) keys.push({ date, mealType: 'DINNER' });
    }
    return keys;
  }, [selectedDates, mealSelections]);

  function toggleDate(date: string) {
    setSelectedDates((prev) => (prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date].sort()));
  }

  function toggleMeal(date: string, type: 'lunch' | 'dinner') {
    setMealSelections((prev) => ({
      ...prev,
      [date]: { lunch: prev[date]?.lunch ?? false, dinner: prev[date]?.dinner ?? false, [type]: !prev[date]?.[type] },
    }));
  }

  async function loadSlotsFor(date: string, mealType: 'LUNCH' | 'DINNER') {
    const key = `${date}__${mealType}`;
    if (slotsCache[key]) return;
    const res = await fetch(`/api/slots?date=${date}&mealType=${mealType}`);
    const data = await res.json();
    setSlotsCache((prev) => ({ ...prev, [key]: data.slots }));
  }

  function ensureDraft(date: string, mealType: 'LUNCH' | 'DINNER'): MealDraft {
    const key = mealSlotId({ date, mealType });
    return drafts[key] ?? { date, mealType, deliverySlotId: null, isStandard: true, items: [], instructions: '' };
  }

  function updateDraft(date: string, mealType: 'LUNCH' | 'DINNER', patch: Partial<MealDraft>) {
    const key = mealSlotId({ date, mealType });
    setDrafts((prev) => ({ ...prev, [key]: { ...ensureDraft(date, mealType), ...patch } }));
  }

  function toggleItem(date: string, mealType: 'LUNCH' | 'DINNER', menuItemId: string, isExtra: boolean) {
    const draft = ensureDraft(date, mealType);
    const exists = draft.items.find((i) => i.menuItemId === menuItemId);
    const items = exists
      ? draft.items.filter((i) => i.menuItemId !== menuItemId)
      : [...draft.items, { menuItemId, quantity: 1, isExtra }];
    updateDraft(date, mealType, { items });
  }

  function setItemQty(date: string, mealType: 'LUNCH' | 'DINNER', menuItemId: string, quantity: number) {
    const draft = ensureDraft(date, mealType);
    const items = draft.items.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity: Math.max(1, quantity) } : i));
    updateDraft(date, mealType, { items });
  }

  function itemPrice(menuItemId: string): number {
    for (const cat of categories) {
      const item = cat.items.find((i) => i.id === menuItemId);
      if (item) return Number(item.price);
    }
    return 0;
  }

  function mealPrice(draft: MealDraft): number {
    let total = draft.isStandard ? Number(standardTiffin?.price ?? 0) : 0;
    for (const item of draft.items) {
      if (draft.isStandard && !item.isExtra) continue;
      total += itemPrice(item.menuItemId) * item.quantity;
    }
    return total;
  }

  const allDrafts = mealKeys.map((k) => ensureDraft(k.date, k.mealType));
  const subtotal = allDrafts.reduce((sum, d) => sum + mealPrice(d), 0);
  const total = Math.max(subtotal - (couponDiscount ?? 0), 0);

  async function applyCoupon() {
    setCouponError('');
    if (!couponCode.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCouponDiscount(data.discount);
      showToast(`Coupon applied: -₹${data.discount.toFixed(2)}`, 'success');
    } catch (err) {
      setCouponDiscount(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon');
    }
  }

  async function submitBooking() {
    if (!selectedAddressId) {
      showToast('Please select a delivery address.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meals: allDrafts.map((d) => ({
            date: d.date,
            mealType: d.mealType,
            deliverySlotId: d.deliverySlotId,
            addressId: selectedAddressId,
            isStandard: d.isStandard,
            items: d.items,
            instructions: d.instructions || undefined,
          })),
          couponCode: couponDiscount !== null ? couponCode : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.payment.provider === 'MOCK') {
        // Mock payment: simulate a successful gateway round-trip, then verify server-side.
        const verifyRes = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingId: data.booking.id,
            orderId: data.payment.orderId,
            paymentId: `mock_pay_${Date.now()}`,
          }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok) throw new Error(verifyData.error);
        router.push(`/customer/bookings/${data.booking.id}?confirmed=1`);
        return;
      }

      // Real Razorpay flow (requires NEXT_PUBLIC_RAZORPAY_KEY_ID + checkout script).
      showToast('Razorpay checkout is not loaded in this demo build — set PAYMENT_MODE=mock or add Razorpay integration.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Booking failed.', 'error');
    } finally {
      setLoading(false);
    }
  }

  function canProceed(): boolean {
    if (step === 0) return selectedDates.length > 0;
    if (step === 1) return mealKeys.length > 0;
    if (step === 2) return mealKeys.every((k) => drafts[mealSlotId(k)]?.deliverySlotId);
    if (step === 3) return mealKeys.every((k) => {
      const d = ensureDraft(k.date, k.mealType);
      return d.isStandard || d.items.filter((i) => !i.isExtra).length > 0;
    });
    if (step === 4) return !!selectedAddressId;
    return true;
  }

  async function goNext() {
    if (step === 1) {
      for (const k of mealKeys) await loadSlotsFor(k.date, k.mealType);
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  return (
    <div className="mx-auto max-w-3xl pb-28">
      {/* Progress */}
      <ol className="mb-8 flex flex-wrap gap-2" aria-label="Booking steps">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              i === step ? 'bg-saffron text-white' : i < step ? 'bg-leaf/20 text-leaf-dark' : 'bg-brown/5 text-brown/40'
            }`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Select Your Dates</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {calendarDays.map((day) => (
              <button
                key={day.date}
                type="button"
                disabled={!day.open}
                onClick={() => toggleDate(day.date)}
                className={`card p-3 text-sm ${!day.open ? 'cursor-not-allowed opacity-40' : ''} ${
                  selectedDates.includes(day.date) ? 'border-2 border-saffron' : ''
                }`}
                title={day.reason}
              >
                {fmtDate(day.date)}
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 1 && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Choose Lunch / Dinner for Each Day</h2>
          <div className="space-y-3">
            {selectedDates.map((date) => {
              const day = calendarDays.find((d) => d.date === date);
              return (
                <div key={date} className="card flex items-center justify-between">
                  <p className="font-semibold">{fmtDate(date)}</p>
                  <div className="flex gap-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        disabled={!day?.lunchBookable}
                        checked={!!mealSelections[date]?.lunch}
                        onChange={() => toggleMeal(date, 'lunch')}
                      />
                      Lunch{!day?.lunchBookable && ' (closed)'}
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        disabled={!day?.dinnerBookable}
                        checked={!!mealSelections[date]?.dinner}
                        onChange={() => toggleMeal(date, 'dinner')}
                      />
                      Dinner{!day?.dinnerBookable && ' (closed)'}
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4">
          <h2 className="mb-2 text-xl font-bold">Choose Delivery Time</h2>
          {mealKeys.map((k) => {
            const key = mealSlotId(k);
            const slots = slotsCache[key] ?? [];
            const draft = ensureDraft(k.date, k.mealType);
            return (
              <div key={key} className="card">
                <p className="mb-3 font-semibold">{fmtDate(k.date)} · {k.mealType}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const full = slot.availability && slot.availability.available <= 0;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={!!full}
                        onClick={() => updateDraft(k.date, k.mealType, { deliverySlotId: slot.id })}
                        className={`rounded-lg border px-3 py-2 text-sm ${full ? 'cursor-not-allowed border-brown/10 opacity-40' : 'border-brown/15'} ${
                          draft.deliverySlotId === slot.id ? 'border-2 border-saffron bg-saffron/5' : ''
                        }`}
                      >
                        {slot.startTime}-{slot.endTime}
                        <br />
                        <span className="text-xs text-brown/50">{full ? 'FULL' : `${slot.availability?.available} left`}</span>
                      </button>
                    );
                  })}
                  {slots.length === 0 && <p className="text-sm text-brown/50">No slots configured for this meal type.</p>}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6">
          <h2 className="mb-2 text-xl font-bold">Customize Your Food</h2>
          {mealKeys.map((k) => {
            const key = mealSlotId(k);
            const draft = ensureDraft(k.date, k.mealType);
            return (
              <div key={key} className="card">
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-semibold">{fmtDate(k.date)} · {k.mealType}</p>
                  <p className="font-bold">₹{mealPrice(draft).toFixed(2)}</p>
                </div>

                <div className="mb-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateDraft(k.date, k.mealType, { isStandard: true })}
                    className={`rounded-full px-4 py-1.5 text-sm ${draft.isStandard ? 'bg-saffron text-white' : 'bg-brown/5'}`}
                  >
                    Standard Tiffin
                  </button>
                  <button
                    type="button"
                    onClick={() => updateDraft(k.date, k.mealType, { isStandard: false })}
                    className={`rounded-full px-4 py-1.5 text-sm ${!draft.isStandard ? 'bg-saffron text-white' : 'bg-brown/5'}`}
                  >
                    Customize
                  </button>
                </div>

                {!draft.isStandard && savedMeals.length > 0 && (
                  <div className="mb-3">
                    <select
                      className="input"
                      defaultValue=""
                      onChange={(e) => {
                        const saved = savedMeals.find((m) => m.id === e.target.value);
                        if (saved) updateDraft(k.date, k.mealType, { items: saved.items.map((i) => ({ ...i, isExtra: false })) });
                      }}
                    >
                      <option value="" disabled>Use a saved meal…</option>
                      {savedMeals.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </div>
                )}

                {!draft.isStandard && (
                  <div className="mb-3 space-y-3">
                    {categories.filter((c) => c.items.some((i) => !i.isExtra)).map((cat) => (
                      <div key={cat.id}>
                        <p className="mb-1 text-sm font-semibold text-brown/70">{cat.name}</p>
                        <div className="flex flex-wrap gap-2">
                          {cat.items.filter((i) => !i.isExtra && i.available).map((item) => {
                            const selected = draft.items.find((di) => di.menuItemId === item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => toggleItem(k.date, k.mealType, item.id, false)}
                                className={`rounded-lg border px-3 py-1.5 text-sm ${selected ? 'border-2 border-leaf bg-leaf/5' : 'border-brown/15'}`}
                              >
                                {item.name} · ₹{item.price}
                                {selected && (
                                  <span className="ml-2 inline-flex items-center gap-1">
                                    <span
                                      role="button"
                                      tabIndex={0}
                                      onClick={(e) => { e.stopPropagation(); setItemQty(k.date, k.mealType, item.id, selected.quantity - 1); }}
                                      className="px-1"
                                    >−</span>
                                    {selected.quantity}
                                    <span
                                      role="button"
                                      tabIndex={0}
                                      onClick={(e) => { e.stopPropagation(); setItemQty(k.date, k.mealType, item.id, selected.quantity + 1); }}
                                      className="px-1"
                                    >+</span>
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <p className="mb-1 text-sm font-semibold text-brown/70">Extras</p>
                  <div className="flex flex-wrap gap-2">
                    {categories.flatMap((c) => c.items).filter((i) => i.isExtra && i.available).map((item) => {
                      const selected = draft.items.find((di) => di.menuItemId === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleItem(k.date, k.mealType, item.id, true)}
                          className={`rounded-lg border px-3 py-1.5 text-sm ${selected ? 'border-2 border-leaf bg-leaf/5' : 'border-brown/15'}`}
                        >
                          {item.name} · ₹{item.price}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {!draft.isStandard && draft.items.some((i) => !i.isExtra) && (
                  <button
                    type="button"
                    className="btn-ghost mb-3 text-xs"
                    onClick={async () => {
                      const name = prompt('Save this tiffin as:', 'My Regular Tiffin');
                      if (!name) return;
                      const res = await fetch('/api/saved-meals', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, items: draft.items.filter((i) => !i.isExtra).map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })) }),
                      });
                      showToast(res.ok ? 'Saved as favorite meal.' : 'Failed to save meal.', res.ok ? 'success' : 'error');
                    }}
                  >
                    ☆ Save as Favorite Meal
                  </button>
                )}

                <div className="mt-3">
                  <label className="label" htmlFor={`instructions-${key}`}>Delivery instructions (optional)</label>
                  <input
                    id={`instructions-${key}`}
                    className="input"
                    value={draft.instructions}
                    onChange={(e) => updateDraft(k.date, k.mealType, { instructions: e.target.value })}
                    placeholder="e.g. Leave with security"
                  />
                </div>
              </div>
            );
          })}
        </section>
      )}

      {step === 4 && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Delivery Address</h2>
          <div className="space-y-3">
            {addresses.map((addr) => (
              <label key={addr.id} className={`card flex cursor-pointer items-start gap-3 ${selectedAddressId === addr.id ? 'border-2 border-saffron' : ''}`}>
                <input type="radio" name="address" checked={selectedAddressId === addr.id} onChange={() => setSelectedAddressId(addr.id)} className="mt-1" />
                <div>
                  <p className="font-semibold">{addr.label}</p>
                  <p className="text-sm text-brown/60">{addr.fullAddress}, {addr.area}, {addr.city} - {addr.pincode}</p>
                </div>
              </label>
            ))}
          </div>
          {!showAddAddress ? (
            <button type="button" onClick={() => setShowAddAddress(true)} className="btn-secondary mt-4">+ Add New Address</button>
          ) : (
            <div className="mt-4">
              <AddressForm
                onSaved={(addr) => {
                  setAddresses((prev) => [...prev, addr]);
                  setSelectedAddressId(addr.id);
                  setShowAddAddress(false);
                }}
                onCancel={() => setShowAddAddress(false)}
              />
            </div>
          )}
        </section>
      )}

      {step === 5 && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Review Your Booking</h2>
          <div className="space-y-3">
            {mealKeys.map((k) => {
              const draft = ensureDraft(k.date, k.mealType);
              const slot = (slotsCache[mealSlotId(k)] ?? []).find((s) => s.id === draft.deliverySlotId);
              return (
                <div key={mealSlotId(k)} className="card">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{fmtDate(k.date)} · {k.mealType}</p>
                    <p className="font-bold">₹{mealPrice(draft).toFixed(2)}</p>
                  </div>
                  <p className="text-sm text-brown/60">{slot ? `${slot.startTime}-${slot.endTime}` : ''}</p>
                  <p className="text-sm text-brown/60">
                    {draft.isStandard ? standardTiffin?.name : draft.items.filter((i) => !i.isExtra).map((i) => `${i.quantity}× ${categories.flatMap((c) => c.items).find((mi) => mi.id === i.menuItemId)?.name}`).join(', ')}
                    {draft.items.some((i) => i.isExtra) && ` + ${draft.items.filter((i) => i.isExtra).map((i) => categories.flatMap((c) => c.items).find((mi) => mi.id === i.menuItemId)?.name).join(', ')}`}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="card mt-4">
            <label htmlFor="coupon" className="label">Coupon Code</label>
            <div className="flex gap-2">
              <input id="coupon" className="input" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
              <button type="button" onClick={applyCoupon} className="btn-secondary shrink-0">Apply</button>
            </div>
            {couponError && <p className="mt-1 text-sm text-red-600">{couponError}</p>}
          </div>

          <div className="card mt-4 space-y-1 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span>-₹{(couponDiscount ?? 0).toFixed(2)}</span></div>
            <div className="mt-2 flex justify-between border-t border-brown/10 pt-2 text-base font-bold"><span>Total</span><span>₹{total.toFixed(2)}</span></div>
            <p className="pt-1 text-xs text-brown/40">Delivery charges and tax (if any) are calculated at checkout.</p>
          </div>
        </section>
      )}

      {step === 6 && (
        <section className="text-center">
          <h2 className="mb-4 text-xl font-bold">Payment</h2>
          <div className="card mx-auto max-w-sm">
            <p className="mb-2 text-brown/60">Amount to pay</p>
            <p className="mb-6 text-3xl font-bold">₹{total.toFixed(2)}</p>
            <button onClick={submitBooking} disabled={loading} className="btn-primary w-full">
              {loading ? 'Processing…' : 'Proceed to Payment'}
            </button>
            <p className="mt-3 text-xs text-brown/40">
              Payments are processed securely. In demo/dev mode, payment is simulated automatically.
            </p>
          </div>
        </section>
      )}

      {/* Sticky nav */}
      <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-brown/10 bg-white px-4 py-3 md:bottom-0">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(s - 1, 0))}
            disabled={step === 0}
            className="btn-ghost disabled:opacity-30"
          >
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={goNext} disabled={!canProceed()} className="btn-primary">
              Next
            </button>
          ) : (
            <span className="text-sm font-semibold text-brown/60">Total: ₹{total.toFixed(2)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
