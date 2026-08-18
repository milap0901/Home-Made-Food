import crypto from 'crypto';
import Razorpay from 'razorpay';

/**
 * Payment integration layer. Two modes:
 *  - "mock": no external credentials needed, used for local/dev/demo. Marks payment
 *    as paid immediately after a simulated client confirmation.
 *  - "razorpay": real Razorpay order + signature verification server-side.
 *
 * PRODUCTION: set PAYMENT_MODE=razorpay and provide RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET
 * (and NEXT_PUBLIC_RAZORPAY_KEY_ID for the client checkout widget).
 */

export const PAYMENT_MODE = process.env.PAYMENT_MODE === 'razorpay' ? 'razorpay' : 'mock';

function getRazorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay credentials are not configured.');
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

export async function createPaymentOrder(bookingId: string, amountInRupees: number) {
  const amountInPaise = Math.round(amountInRupees * 100);

  if (PAYMENT_MODE === 'mock') {
    return {
      provider: 'MOCK' as const,
      orderId: `mock_order_${bookingId}`,
      amount: amountInPaise,
      currency: 'INR',
      keyId: 'mock_key',
    };
  }

  const razorpay = getRazorpayClient();
  const order = await razorpay.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: bookingId,
  });

  return {
    provider: 'RAZORPAY' as const,
    orderId: order.id,
    amount: amountInPaise,
    currency: 'INR',
    keyId: process.env.RAZORPAY_KEY_ID!,
  };
}

export interface VerifyPaymentInput {
  orderId: string;
  paymentId: string;
  signature?: string;
}

/** Server-side payment verification. NEVER trust a client-reported "success" alone. */
export function verifyPayment(input: VerifyPaymentInput): { valid: boolean; reason?: string } {
  if (PAYMENT_MODE === 'mock') {
    // Mock mode: accept any paymentId that references the mock order for demo/dev purposes.
    if (input.orderId.startsWith('mock_order_') && input.paymentId) {
      return { valid: true };
    }
    return { valid: false, reason: 'Invalid mock payment reference.' };
  }

  if (!process.env.RAZORPAY_KEY_SECRET) {
    return { valid: false, reason: 'Payment gateway is not configured.' };
  }
  if (!input.signature) {
    return { valid: false, reason: 'Missing payment signature.' };
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest('hex');

  if (expectedSignature !== input.signature) {
    return { valid: false, reason: 'Payment signature verification failed.' };
  }
  return { valid: true };
}
