import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { ContactForm } from '@/components/contact-form';

export const metadata: Metadata = { title: 'Contact', description: 'Get in touch with our team.' };

export default async function ContactPage() {
  const settings = await prisma.businessSetting.findUnique({ where: { id: 'singleton' } });

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-2 text-3xl font-bold">Contact Us</h1>
      <p className="mb-8 text-brown/60">Questions about booking, delivery areas, or menu? Reach out anytime.</p>

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        {settings?.phone && (
          <div className="card">
            <p className="text-sm text-brown/50">Phone</p>
            <p className="font-semibold">{settings.phone}</p>
          </div>
        )}
        {settings?.email && (
          <div className="card">
            <p className="text-sm text-brown/50">Email</p>
            <p className="font-semibold">{settings.email}</p>
          </div>
        )}
      </div>

      <ContactForm />
    </div>
  );
}
