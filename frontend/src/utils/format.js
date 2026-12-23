export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(d);
};
export const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
export const fmtSize = (b = 0) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`);

const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const getTicketAging = (ticket, nowMs = Date.now()) => {
  if (!ticket) return 0;
  if (ticket.status === 'Closed') {
    if (typeof ticket.agingDays === 'number') return ticket.agingDays;
    if (!ticket.createdAt || !ticket.closedAt) return 0;
    const diff = new Date(ticket.closedAt).getTime() - new Date(ticket.createdAt).getTime();
    return Number.isFinite(diff) ? Math.max(0, Math.floor(diff / MS_PER_DAY)) : 0;
  }
  if (ticket.createdAt) {
    const createdMs = new Date(ticket.createdAt).getTime();
    if (Number.isFinite(createdMs)) return Math.max(0, Math.floor((nowMs - createdMs) / MS_PER_DAY));
  }
  return typeof ticket.agingDays === 'number' ? Math.max(0, ticket.agingDays) : 0;
};
