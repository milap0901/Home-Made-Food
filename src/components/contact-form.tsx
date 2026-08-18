'use client';

import { useState } from 'react';
import { useToast } from '@/components/toast';

export function ContactForm() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          message: form.get('message'),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setSent(true);
      showToast('Message sent! We will get back to you shortly.', 'success');
      e.currentTarget.reset();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message.', 'error');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return <p className="card text-center text-leaf-dark">Thanks for reaching out — we&apos;ll be in touch soon.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <div>
        <label htmlFor="name" className="label">Name</label>
        <input id="name" name="name" required className="input" />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required className="input" />
      </div>
      <div>
        <label htmlFor="message" className="label">Message</label>
        <textarea id="message" name="message" required rows={5} className="input" />
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? 'Sending…' : 'Send Message'}
      </button>
    </form>
  );
}
