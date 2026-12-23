import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Loader2, Lock, User } from 'lucide-react';
import { StatusBadge, PriorityBadge, TicketAgingBadge, Loading, Empty } from './ui';
import { STATUSES, STATUS_DOT, STATUS_STYLES } from '../utils/constants';
import { fmtDate, getTicketAging } from '../utils/format';

const BAR = { Low: 'border-l-slate-300', Medium: 'border-l-blue-400', High: 'border-l-orange-400', Critical: 'border-l-red-500' };

function InlineStatusSelect({ ticket, busy, onChange }) {
  return (
    <div
      className="relative inline-flex items-center"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <span className={`pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full ${STATUS_DOT[ticket.status]}`} />
      <select
        value={ticket.status}
        disabled={busy}
        aria-label={`Change status for ${ticket.ticketId}`}
        onChange={(e) => {
          const next = e.target.value;
          if (next && next !== ticket.status) onChange(ticket, next);
        }}
        className={`cursor-pointer appearance-none rounded-full py-1 pl-5 pr-7 text-xs font-medium ring-1 ring-inset transition focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:cursor-wait disabled:opacity-60 ${STATUS_STYLES[ticket.status]}`}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s} className="bg-white text-slate-800">{s}</option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-2 text-current opacity-70">
        {busy ? <Loader2 size={12} className="animate-spin" /> : <ChevronDown size={13} />}
      </span>
    </div>
  );
}

function InlineAssigneeSelect({ ticket, staff, busy, onChange }) {
  const deptId = ticket.department?._id;
  const sameDept = staff.filter((u) => u.department?._id === deptId);
  const others = staff.filter((u) => u.department?._id !== deptId);
  const currentId = ticket.assignedTo?._id || '';
  return (
    <div
      className="relative inline-flex items-center"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <select
        value={currentId}
        disabled={busy}
        aria-label={`Assign ${ticket.ticketId}`}
        onChange={(e) => {
          const next = e.target.value;
          if (next !== currentId) onChange(ticket, next || null);
        }}
        className={`max-w-[160px] cursor-pointer appearance-none truncate rounded-md border py-1 pl-2.5 pr-6 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:cursor-wait disabled:opacity-60 ${
          currentId
            ? 'border-brand-200 bg-brand-50 text-brand-700 hover:border-brand-300'
            : 'border-dashed border-slate-300 bg-white text-slate-500 hover:border-brand-300'
        }`}
      >
        <option value="" className="bg-white text-slate-600">Unassigned</option>
        {sameDept.length > 0 && (
          <optgroup label={`${ticket.department?.name || 'Department'} team`}>
            {sameDept.map((u) => <option key={u._id} value={u._id} className="bg-white text-slate-800">{u.name}</option>)}
          </optgroup>
        )}
        {others.length > 0 && (
          <optgroup label="Other employees">
            {others.map((u) => (
              <option key={u._id} value={u._id} className="bg-white text-slate-800">
                {u.name}{u.department ? ` (${u.department.name})` : ''}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      <span className="pointer-events-none absolute right-1.5 text-slate-400">
        {busy ? <Loader2 size={12} className="animate-spin text-brand-500" /> : <ChevronDown size={12} />}
      </span>
    </div>
  );
}

export default function TicketTable({
  tickets,
  loading,
  showOwner = true,
  emptyHint,
  onStatusChange,
  canUpdateRow,
  updatingId,
  onAssignChange,
  assigningId,
  staff = [],
  currentUserId,
}) {
  const nav = useNavigate();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  if (loading) return <Loading />;
  if (!tickets.length) return <Empty title="No tickets found" hint={emptyHint || 'Try changing or clearing the filters.'} />;
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr>
            <th className="th">Ticket</th><th className="th">Subject</th><th className="th">Department</th>
            <th className="th">Priority</th><th className="th">Status</th>
            {showOwner && <th className="th">Raised by</th>}
            <th className="th">Assigned to</th><th className="th">Created</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tickets.map((t) => {
            const allowStatus = Boolean(onStatusChange && (!canUpdateRow || canUpdateRow(t)));
            const isMine = Boolean(currentUserId && t.assignedTo?._id === currentUserId);
            const lockedByOther = Boolean(onStatusChange && !allowStatus && t.assignedTo);
            const aging = getTicketAging(t, now);
            const showAging = t.status !== 'Closed' && aging >= 1;
            return (
              <tr key={t._id} tabIndex={0} onClick={() => nav(`/tickets/${t._id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/tickets/${t._id}`)}
                  className={`cursor-pointer border-l-4 ${BAR[t.priority]} hover:bg-brand-50/50`}>
                <td className="td whitespace-nowrap font-semibold text-brand-600">{t.ticketId}</td>
                <td className="td max-w-xs"><span className="line-clamp-1 font-medium text-slate-800">{t.subject}</span></td>
                <td className="td whitespace-nowrap">{t.department?.name}</td>
                <td className="td"><PriorityBadge priority={t.priority} /></td>
                <td className="td">
                  {allowStatus ? (
                    <InlineStatusSelect ticket={t} busy={updatingId === t._id} onChange={onStatusChange} />
                  ) : (
                    <span className="inline-flex items-center gap-1" title={lockedByOther ? `Being handled by ${t.assignedTo.name}` : undefined}>
                      <StatusBadge status={t.status} />
                      {lockedByOther && <Lock size={12} className="text-slate-400" aria-label={`Handled by ${t.assignedTo.name}`} />}
                    </span>
                  )}
                </td>
                {showOwner && <td className="td whitespace-nowrap">{t.createdBy?.name}</td>}
                <td className="td whitespace-nowrap">
                  <div className="flex flex-col items-start gap-1">
                    {onAssignChange ? (
                      <InlineAssigneeSelect ticket={t} staff={staff} busy={assigningId === t._id} onChange={onAssignChange} />
                    ) : t.assignedTo ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded ${isMine ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-brand-600'}`}>
                          <User size={12} />
                        </span>
                        <span className={isMine ? 'font-semibold text-brand-700' : 'text-slate-700'}>{t.assignedTo.name}</span>
                        {isMine && <span className="text-[10px] font-semibold text-brand-600">(You)</span>}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-dashed border-amber-300 bg-amber-50/70 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                        Unassigned
                      </span>
                    )}
                    {showAging && <TicketAgingBadge days={aging} status={t.status} />}
                  </div>
                </td>
                <td className="td whitespace-nowrap text-slate-500">{fmtDate(t.createdAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
