import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Loader2, Inbox, ChevronLeft, ChevronRight } from 'lucide-react';
import { STATUS_STYLES, STATUS_DOT, PRIORITY_STYLES } from '../utils/constants';

export const Spinner = ({ className = '' }) => <Loader2 className={`animate-spin text-brand-500 ${className}`} size={28} />;

export const Loading = () => <div className="grid place-items-center py-16"><Spinner /></div>;

export const Empty = ({ title = 'Nothing here yet', hint, action }) => (
  <div className="flex flex-col items-center gap-2 py-14 text-center">
    <div className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-500"><Inbox size={22} /></div>
    <p className="font-medium text-slate-700">{title}</p>
    {hint && <p className="max-w-sm text-sm text-slate-500">{hint}</p>}
    {action}
  </div>
);

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
    {status}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${PRIORITY_STYLES[priority]}`}>{priority}</span>
);

export const TicketAgingBadge = ({ days, label = 'Ticket Aging :', status }) => (
  <span
    title={`${status || 'Ticket'} for ${days} full day${days === 1 ? '' : 's'} (increases by 1 every 24 hours until closed)`}
    aria-label={`Ticket Aging ${days} day${days === 1 ? '' : 's'}`}
    className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-800"
  >
    {label && <span>{label}</span>}
    <span className="inline-flex min-w-[26px] items-center justify-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-red-600">
      {days}
    </span>
  </span>
);

export function Modal({ open, onClose, title, children, size = 'max-w-2xl' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative flex max-h-[92vh] w-full ${size} animate-pop flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`}>
        <div className="flex items-center justify-between rounded-t-2xl border-b border-brand-100 bg-brand-50 px-5 py-3.5">
          <h2 className="font-semibold text-brand-700">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-red-500"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmText = 'Confirm', danger, busy, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="max-w-md">
      <p className="text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy} onClick={onConfirm}>{busy && <Spinner className="!text-white" />}{confirmText}</button>
      </div>
    </Modal>
  );
}

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{title}</h1>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);

function AnimatedNumber({ value, duration = 700 }) {
  const isNum = typeof value === 'number' && Number.isFinite(value);
  const [display, setDisplay] = useState(() => (isNum ? 0 : value));
  const prevRef = useRef(0);

  useEffect(() => {
    if (!isNum) {
      setDisplay(value);
      return undefined;
    }
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || value === prevRef.current) {
      prevRef.current = value;
      setDisplay(value);
      return undefined;
    }
    const startVal = prevRef.current;
    const diff = value - startVal;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const current = Math.round(startVal + diff * eased);
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, isNum, duration]);

  if (!isNum) return <>{value ?? '-'}</>;
  return <>{display.toLocaleString('en-IN')}</>;
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'brand', to }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600', sky: 'bg-sky-50 text-sky-600', indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600', slate: 'bg-slate-100 text-slate-600', emerald: 'bg-emerald-50 text-emerald-600', zinc: 'bg-zinc-100 text-zinc-600',
  };
  const body = (
    <div className="card flex h-full items-center gap-4 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${tones[tone]}`}><Icon size={20} /></div>
      <div className="min-w-0">
        <p className="truncate text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-semibold tabular-nums text-slate-900"><AnimatedNumber value={value} /></p>
        {hint && <p className="truncate text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
}

export function Pagination({ page, pages, total, limit = 10, onChange }) {
  if (!total) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-500">
      <span>{from}-{to} of {total}</span>
      <div className="flex items-center gap-1">
        <button className="icon-btn disabled:opacity-40" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
        <span className="px-2">Page {page} of {pages}</span>
        <button className="icon-btn disabled:opacity-40" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}

export function Field({ label, error, children, required }) {
  return (
    <div>
      <label className="label">{label}{required && <span className="text-red-500"> *</span>}</label>
      {children}
      {error && <p className="err">{error}</p>}
    </div>
  );
}
