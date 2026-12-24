import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Building2, CheckCircle2, ClipboardCheck, Inbox, Loader, MessageSquareMore, PauseCircle, Plus, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import api, { errMsg } from '../../services/api';
import { useAuth } from '../../store/AuthContext';
import { useUI } from '../../store/UIContext';
import { hasMenu } from '../../utils/constants';
import { Loading, PageHeader, StatCard } from '../../components/ui';
import TicketTable from '../../components/TicketTable';
import { Panel } from '../admin/Dashboard';

export default function UserDashboard() {
  const { user } = useAuth();
  const { refreshKey, openCreate } = useUI();
  const [s, setS] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/tickets/stats/my'), api.get('/tickets/my-tickets', { params: { limit: 5 } })])
      .then(([a, b]) => { setS(a.data); setRecent(b.data.tickets); })
      .catch((e) => toast.error(errMsg(e)));
  }, [refreshKey]);

  if (!s) return <Loading />;
  const dept = s.department;
  const canCreate = hasMenu(user, 'create_ticket');
  const canMy = hasMenu(user, 'my_tickets');
  const canAssigned = hasMenu(user, 'assigned_tasks');
  const canDept = hasMenu(user, 'department_tickets');
  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="Here is where your tickets stand">
        {canCreate && <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Create ticket</button>}
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard icon={Ticket} label="Total created" value={s.total} to={canMy ? '/my-tickets' : undefined} />
        <StatCard icon={ClipboardCheck} label="Assigned tasks" value={s.assigned} tone="brand" to={canAssigned ? '/assigned-tasks' : undefined} />
        <StatCard icon={Inbox} label="Open" value={s.open} tone="sky" />
        <StatCard icon={Loader} label="In progress" value={s.inProgress} tone="indigo" />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={s.resolvedTotal ?? s.resolved}
          hint={s.resolved > 0 ? `${s.resolved} awaiting close` : s.resolvedTotal > 0 ? 'All closed' : undefined}
          tone="emerald"
          to={canMy ? '/my-tickets?status=ResolvedHistory' : undefined}
        />
        <StatCard icon={Archive} label="Closed" value={s.closed} tone="zinc" />
      </div>
      {dept && canDept && (
        <section className="mt-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Building2 size={16} className="text-brand-600" /> {dept.name} department queue
            </h2>
            <Link to="/department-tickets" className="text-sm font-medium text-brand-600 hover:underline">Manage department tickets</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard icon={Ticket} label="All department" value={dept.total} to="/department-tickets" />
            <StatCard icon={Inbox} label="Open" value={dept.open} tone="sky" to="/department-tickets?status=Open" />
            <StatCard icon={Loader} label="Work In Progress" value={dept.inProgress} tone="indigo" to="/department-tickets?status=Work%20In%20Progress" />
            <StatCard icon={MessageSquareMore} label="Awaiting Information" value={dept.awaitingInfo ?? 0} tone="amber" to="/department-tickets?status=Awaiting%20Information" />
            <StatCard icon={PauseCircle} label="On Hold" value={dept.onHold ?? 0} tone="slate" to="/department-tickets?status=On%20Hold" />
            <StatCard
              icon={CheckCircle2}
              label="Resolved"
              value={dept.resolvedTotal ?? dept.resolved}
              hint={dept.resolved > 0 ? `${dept.resolved} awaiting close` : dept.resolvedTotal > 0 ? 'All closed' : undefined}
              tone="emerald"
              to="/department-tickets?status=ResolvedHistory"
            />
          </div>
        </section>
      )}
      {s.awaitingMe > 0 && (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {s.awaitingMe} of your tickets {s.awaitingMe === 1 ? 'is' : 'are'} awaiting information from you.{' '}
          {canMy ? <Link className="font-semibold underline" to="/my-tickets?status=Awaiting%20Information">View &amp; reply</Link> : 'Open it and add a comment.'}
        </p>
      )}
      {s.assigned > 0 && canAssigned && <p className="mt-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">{s.assigned} active ticket{s.assigned === 1 ? ' is' : 's are'} assigned to you. Open <Link className="font-semibold underline" to="/assigned-tasks">Assigned Tasks</Link> to manage {s.assigned === 1 ? 'it' : 'them'}.</p>}
      <Panel title="Recent tickets" className="mt-5" action={canMy ? <Link to="/my-tickets" className="text-sm font-medium text-brand-600 hover:underline">View all</Link> : null}>
        <TicketTable tickets={recent} loading={false} showOwner={false} emptyHint={canCreate ? 'You have not raised any tickets yet. Use "Create ticket" to get started.' : 'You have not raised any tickets yet.'} />
      </Panel>
    </>
  );
}
