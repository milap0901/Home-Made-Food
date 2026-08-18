import { describe, it, expect } from 'vitest';
import { reserveSlotCapacity } from '@/server/business-rules';

/**
 * In-memory fake of the two Prisma calls reserveSlotCapacity relies on, mimicking
 * Postgres row-level atomicity for `updateMany` with a `count: { lt: capacity }` guard.
 * This verifies the capacity-race logic itself, independent of a real database.
 */
function makeFakeTx(capacity: number) {
  const state = { count: 0 };
  return {
    deliverySlot: {
      findUnique: async () => ({ id: 'slot-1', active: true, capacity }),
    },
    slotBookingCount: {
      upsert: async () => state,
      // Simulates an atomic conditional UPDATE ... WHERE count < capacity.
      updateMany: async ({ where, data }: { where: { count: { lt: number } }; data: { count: { increment: number } } }) => {
        if (state.count < where.count.lt) {
          state.count += data.count.increment;
          return { count: 1 };
        }
        return { count: 0 };
      },
    },
  } as never;
}

describe('slot capacity race condition', () => {
  it('allows exactly `capacity` concurrent reservations and rejects the rest', async () => {
    const capacity = 5;
    const tx = makeFakeTx(capacity);
    const attempts = 10;

    const results = await Promise.all(
      Array.from({ length: attempts }, () => reserveSlotCapacity(tx, 'slot-1', new Date('2026-08-20T00:00:00Z')))
    );

    const succeeded = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok).length;

    expect(succeeded).toBe(capacity);
    expect(failed).toBe(attempts - capacity);
  });

  it('rejects reservation when the slot is inactive', async () => {
    const tx = {
      deliverySlot: { findUnique: async () => ({ id: 'slot-1', active: false, capacity: 5 }) },
      slotBookingCount: { upsert: async () => ({}), updateMany: async () => ({ count: 0 }) },
    } as never;

    const result = await reserveSlotCapacity(tx, 'slot-1', new Date());
    expect(result.ok).toBe(false);
  });
});
