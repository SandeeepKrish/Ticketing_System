import { fmtDateTime, getTicketAging } from './format';

const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export function downloadTicketsCsv(tickets, name = 'tickets') {
  const head = ['Ticket ID', 'Subject', 'Department', 'Priority', 'Status', 'Created By', 'Assigned To', 'Ticket Aging (Days)', 'Created', 'Resolved', 'Closed'];
  const rows = tickets.map((t) => [
    t.ticketId, t.subject, t.department?.name, t.priority, t.status, t.createdBy?.name, t.assignedTo?.name || '',
    getTicketAging(t),
    fmtDateTime(t.createdAt), t.resolvedAt ? fmtDateTime(t.resolvedAt) : '', t.closedAt ? fmtDateTime(t.closedAt) : '',
  ]);
  const csv = [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
