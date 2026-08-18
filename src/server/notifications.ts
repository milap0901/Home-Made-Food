import { prisma } from '@/lib/prisma';

/**
 * Notification integration layer. Always writes an in-app notification.
 * External channels (SMS/WhatsApp/Email) are stubbed behind NOTIFICATIONS_MODE:
 *  - "mock": logs to console only (default, no credentials required)
 *  - "live": wire real providers here (Twilio, WhatsApp Cloud API, Resend, etc.)
 */

export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'PAYMENT_SUCCESSFUL'
  | 'BOOKING_MODIFIED'
  | 'BOOKING_CANCELLED'
  | 'TIFFIN_REMINDER'
  | 'TIFFIN_PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED';

export async function notify(userId: string, type: NotificationType, title: string, message: string) {
  await prisma.notification.create({
    data: { userId, type, title, message },
  });

  const mode = process.env.NOTIFICATIONS_MODE === 'live' ? 'live' : 'mock';
  if (mode === 'mock') {
    console.log(`[notify:mock] user=${userId} type=${type} title="${title}"`);
    return;
  }

  // TODO(production): call SMS/WhatsApp/Email providers here using
  // SMS_API_KEY / WHATSAPP_API_KEY / EMAIL_API_KEY from environment.
}
