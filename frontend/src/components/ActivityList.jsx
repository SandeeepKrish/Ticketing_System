import { Link } from 'react-router-dom';
import { timeAgo } from '../utils/format';
import { Empty } from './ui';

export const describe = (h) => {
  if (h.action === 'created') return 'created the ticket';
  if (h.action === 'status_change') return `changed status from ${h.fromStatus} to ${h.toStatus}`;
  return (h.remarks || h.action).replace(/^./, (c) => c.toLowerCase());
};

export default function ActivityList({ items }) {
  if (!items.length) return <Empty title="No activity yet" />;
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((h) => (
        <li key={h._id} className="flex gap-3 px-4 py-3 text-sm">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-400" />
          <div className="min-w-0">
            <p className="text-slate-700">
              <span className="font-medium">{h.updatedBy?.name || 'Someone'}</span> {describe(h)}{' '}
              {h.ticket && <Link to={`/tickets/${h.ticket._id}`} className="font-semibold text-brand-600 hover:underline">{h.ticket.ticketId}</Link>}
            </p>
            <p className="text-xs text-slate-400">{timeAgo(h.createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
