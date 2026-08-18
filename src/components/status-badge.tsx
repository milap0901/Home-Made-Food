import clsx from 'clsx';

const STYLES: Record<string, string> = {
  SCHEDULED: 'bg-blue-100 text-blue-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
  CONFIRMED: 'bg-leaf/10 text-leaf-dark',
  PREPARING: 'bg-orange-100 text-orange-700',
  READY: 'bg-purple-100 text-purple-700',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-700',
  DELIVERED: 'bg-leaf/10 text-leaf-dark',
  SKIPPED: 'bg-gray-100 text-gray-600',
  CANCELLED: 'bg-red-100 text-red-700',
  PAID: 'bg-leaf/10 text-leaf-dark',
  FAILED: 'bg-red-100 text-red-700',
  REFUNDED: 'bg-gray-100 text-gray-600',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={clsx('badge', STYLES[status] ?? 'bg-gray-100 text-gray-600')}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
