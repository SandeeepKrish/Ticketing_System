import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import api, { errMsg } from '../services/api';
import { useAuth } from '../store/AuthContext';
import { useUI } from '../store/UIContext';
import { hasMenu, PRIORITIES, STATUS_SELECT_GROUPS, STATUS_TABS } from '../utils/constants';
import { downloadTicketsCsv } from '../utils/csv';
import TicketTable from './TicketTable';
import { PageHeader, Pagination } from './ui';

const BLANK = { search: '', status: '', priority: '', department: '', assignedTo: '', from: '', to: '' };

// Shared list used by admin ticket pages (mode="admin"), employee "My Tickets" (mode="my"),
// the assigned tasks page (mode="assigned"), and the department queue page (mode="department").
export default function TicketsView({ mode = 'admin', fixedStatus, title, subtitle }) {
  const admin = mode === 'admin';
  const deptMode = mode === 'department';
  const assignedMode = mode === 'assigned';
  const { user } = useAuth();
  const { refreshKey, openCreate, bump } = useUI();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({
    ...BLANK,
    status: fixedStatus || params.get('status') || '',
    search: params.get('search') || '',
    department: admin ? params.get('department') || '' : '',
  });
  const [debounced, setDebounced] = useState(filters.search);
  const [scope, setScope] = useState(deptMode ? 'department' : assignedMode ? 'assigned' : 'created');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ tickets: [], total: 0, pages: 1, counts: null });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [assigningId, setAssigningId] = useState('');
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);

  const effectiveScope = deptMode ? 'department' : assignedMode ? 'assigned' : scope;
  const canQuickUpdate = admin || effectiveScope === 'department' || effectiveScope === 'assigned';
  const canUpdateRow = (ticket) => {
    if (admin) return true;
    if (!ticket.assignedTo) return effectiveScope === 'department';
    return ticket.assignedTo._id === user?._id;
  };

  // React to top-bar quick search, status links, and department links while already on this page.
  useEffect(() => {
    setFilters((f) => ({
      ...f,
      search: params.get('search') || '',
      status: fixedStatus || params.get('status') || '',
      department: admin ? params.get('department') || '' : '',
    }));
    setPage(1);
  }, [params, admin, fixedStatus]);

  useEffect(() => { const t = setTimeout(() => setDebounced(filters.search), 350); return () => clearTimeout(t); }, [filters.search]);

  useEffect(() => {
    if (admin) {
      api.get('/departments').then((r) => setDepartments(r.data.departments)).catch(() => {});
      api.get('/users', { params: { isActive: true } }).then((r) => setStaff(r.data.users)).catch(() => {});
    }
  }, [admin]);

  const query = useMemo(() => {
    const q = { page, limit: 10 };
    Object.entries(filters).forEach(([k, v]) => {
      if (!v || k === 'search') return;
      if (k === 'department' && !admin) return;
      q[k] = v;
    });
    if (debounced) q.search = debounced;
    if (fixedStatus) q.status = fixedStatus;
    if (!admin) q.scope = effectiveScope;
    return q;
  }, [filters, debounced, page, effectiveScope, admin, fixedStatus]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    api.get(admin ? '/tickets' : '/tickets/my-tickets', { params: query })
      .then((r) => live && setData(r.data))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [query, refreshKey, admin]);

  const set = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(1); };
  const setTabStatus = (statusKey) => { setFilters((f) => ({ ...f, status: statusKey })); setPage(1); };
  const hasFilters = Object.entries(filters).some(([k, v]) => v && !(k === 'status' && fixedStatus));
  const clear = () => { setFilters({ ...BLANK, status: fixedStatus || '' }); setPage(1); };

  const handleStatusChange = async (ticket, nextStatus) => {
    setUpdatingId(ticket._id);
    try {
      const wasUnassigned = !ticket.assignedTo && !admin;
      const { data: updated } = await api.patch(`/tickets/${ticket._id}/status`, { status: nextStatus });
      const claimedByMe = wasUnassigned && updated.ticket?.assignedTo?._id === user?._id;
      toast.success(claimedByMe ? `${ticket.ticketId} assigned to you & moved to ${nextStatus}` : `${ticket.ticketId} moved to ${nextStatus}`);
      bump();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setUpdatingId('');
    }
  };

  const handleAssignChange = async (ticket, assigneeId) => {
    setAssigningId(ticket._id);
    try {
      const { data: updated } = await api.patch(`/tickets/${ticket._id}/assign`, { assignedTo: assigneeId });
      const name = updated.ticket?.assignedTo?.name;
      toast.success(name ? `${ticket.ticketId} assigned to ${name}` : `${ticket.ticketId} unassigned`);
      bump();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setAssigningId('');
    }
  };

  const exportCsv = async () => {
    try {
      const { data: all } = await api.get(admin ? '/tickets' : '/tickets/my-tickets', { params: { ...query, page: 1, limit: 1000 } });
      downloadTicketsCsv(all.tickets);
      toast.success(`Exported ${all.tickets.length} tickets`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const scopeOptions = [
    ...(hasMenu(user, 'my_tickets') ? [['created', 'Created by me']] : []),
    ...(hasMenu(user, 'assigned_tasks') ? [['assigned', 'Assigned Tasks']] : []),
    ...(user?.department && hasMenu(user, 'department_tickets') ? [['department', `${user.department.name || 'My'} department`]] : []),
  ];

  const canCreate = admin || hasMenu(user, 'create_ticket');

  useEffect(() => {
    if (mode !== 'my' || !scopeOptions.length) return;
    if (!scopeOptions.some(([k]) => k === scope)) setScope(scopeOptions[0][0]);
  }, [mode, scope, user]); // eslint-disable-line react-hooks/exhaustive-deps

  const emptyHint = !hasFilters && !admin
    ? effectiveScope === 'department'
      ? 'No tickets have been submitted for your department yet.'
      : effectiveScope === 'created'
        ? 'You have not raised any tickets yet. Use "Create ticket" to get started.'
        : 'No tickets are assigned to you yet. Respond to an unassigned department ticket or wait for an administrator to assign one.'
    : undefined;

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        <button className="btn-secondary" onClick={exportCsv}><Download size={16} /> Export CSV</button>
        {!admin && canCreate && <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Create ticket</button>}
      </PageHeader>

      {mode === 'my' && scopeOptions.length > 1 && (
        <div className="mb-4 inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-1 text-sm">
          {scopeOptions.map(([k, l]) => (
            <button key={k} onClick={() => { setScope(k); setPage(1); }}
              className={`rounded-md px-3 py-1.5 font-medium transition ${scope === k ? 'bg-brand-500 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>{l}</button>
          ))}
        </div>
      )}

      {fixedStatus === 'Resolved' && data.counts && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <p>
            <span className="font-semibold">{data.counts.Resolved}</span> awaiting close
            <span className="mx-2 text-emerald-400">·</span>
            <span className="font-semibold">{data.counts.ResolvedHistory}</span> total resolved (including {Math.max(0, data.counts.ResolvedHistory - data.counts.Resolved)} closed)
          </p>
          <Link to={admin ? '/admin/tickets?status=ResolvedHistory' : '?status=ResolvedHistory'} className="font-semibold text-emerald-700 underline hover:text-emerald-900">
            View all resolved
          </Link>
        </div>
      )}

      {!fixedStatus && filters.status === 'ResolvedHistory' && data.counts && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <p>
            Showing all <span className="font-semibold">{data.counts.ResolvedHistory}</span> resolved tickets
            <span className="mx-2 text-emerald-400">·</span>
            {data.counts.Resolved} awaiting close, {Math.max(0, data.counts.ResolvedHistory - data.counts.Resolved)} closed
          </p>
          <button type="button" onClick={() => setTabStatus('Resolved')} className="font-semibold text-emerald-700 underline hover:text-emerald-900">
            Show awaiting close only
          </button>
        </div>
      )}

      {!fixedStatus && (
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter tickets by status">
          {STATUS_TABS.map((tab) => {
            const active = filters.status === tab.key || (tab.key === 'Pending' && ['Awaiting Information', 'On Hold'].includes(filters.status));
            const count = data.counts?.[tab.countKey];
            return (
              <button
                key={tab.countKey}
                type="button"
                role="tab"
                aria-selected={active}
                title={tab.title}
                onClick={() => setTabStatus(tab.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
                }`}
              >
                <span>{tab.label}</span>
                {typeof count === 'number' && (
                  <span className={`rounded-full px-1.5 py-0.5 text-xs font-semibold leading-none ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="card mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search ticket ID or subject" value={filters.search} onChange={set('search')} aria-label="Search tickets" />
          </div>
          {!fixedStatus && (
            <select className="input" value={filters.status} onChange={set('status')} aria-label="Status">
              <option value="">All statuses</option>
              <option value="Pending">Pending (Awaiting Info + On Hold)</option>
              <option value="ResolvedHistory">All resolved (incl. closed)</option>
              {STATUS_SELECT_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.options.map((s) => <option key={s} value={s}>{s}</option>)}
                </optgroup>
              ))}
            </select>
          )}
          <select className="input" value={filters.priority} onChange={set('priority')} aria-label="Priority">
            <option value="">All priorities</option>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
          {admin && (
            <>
              <select className="input" value={filters.department} onChange={set('department')} aria-label="Department">
                <option value="">All departments</option>{departments.map((d) => <option key={d._id} value={d._id}>{d.name}{d.isActive ? '' : ' (inactive)'}</option>)}
              </select>
              <select className="input" value={filters.assignedTo} onChange={set('assignedTo')} aria-label="Assigned employee">
                <option value="">Any assignee</option><option value="unassigned">Unassigned</option>
                {staff.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
              <input type="date" className="input" value={filters.from} onChange={set('from')} aria-label="Created from" title="Created from" />
              <input type="date" className="input" value={filters.to} onChange={set('to')} aria-label="Created to" title="Created to" />
            </>
          )}
          {hasFilters && <button className="btn-secondary" onClick={clear}><X size={16} /> Clear filters</button>}
        </div>
        {canQuickUpdate && (
          <p className="mt-2.5 text-xs text-slate-400">
            {admin
              ? 'Tip: Click any status pill to move tabs, or use the Assigned to dropdown to route a ticket directly to a department user.'
              : effectiveScope === 'department'
                ? 'Tip: Unassigned tickets are automatically assigned to the first department user who replies or updates status.'
                : 'Tip: Click any status pill to move a ticket directly to Open, Work In Progress, Pending, Resolved, or Closed.'}
          </p>
        )}
      </div>

      <div className="card overflow-hidden">
        <TicketTable
          tickets={data.tickets}
          loading={loading}
          showOwner={admin || effectiveScope !== 'created'}
          emptyHint={emptyHint}
          onStatusChange={canQuickUpdate ? handleStatusChange : undefined}
          canUpdateRow={canUpdateRow}
          updatingId={updatingId}
          onAssignChange={admin ? handleAssignChange : undefined}
          assigningId={assigningId}
          staff={staff}
          currentUserId={user?._id}
        />
        <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
      </div>
    </>
  );
}
