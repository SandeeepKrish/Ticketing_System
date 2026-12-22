import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, CheckCircle2, Clock, Inbox, Loader, Ticket } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import api, { errMsg } from '../../services/api';
import { useUI } from '../../store/UIContext';
import { Loading, PageHeader, StatCard } from '../../components/ui';
import TicketTable from '../../components/TicketTable';
import ActivityList from '../../components/ActivityList';
import { PRIORITY_COLORS, STATUS_COLORS } from '../../utils/constants';

export const Panel = ({ title, action, children, className = '' }) => (
  <section className={`card overflow-hidden ${className}`}>
    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
      <h2 className="font-semibold text-slate-800">{title}</h2>{action}
    </div>
    {children}
  </section>
);

export const Donut = ({ data, colors }) => {
  const shown = data.filter((d) => d.value > 0);
  if (!shown.length) return <p className="py-16 text-center text-sm text-slate-500">No data yet</p>;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={shown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
          {shown.map((d) => <Cell key={d.name} fill={colors[d.name]} />)}
        </Pie>
        <Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default function AdminDashboard() {
  const { refreshKey } = useUI();
  const [s, setS] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/tickets/stats/summary'), api.get('/tickets', { params: { limit: 6 } })])
      .then(([a, b]) => { setS(a.data); setRecent(b.data.tickets); })
      .catch((e) => toast.error(errMsg(e)));
  }, [refreshKey]);

  if (!s) return <Loading />;
  const t = s.totals;
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live overview of every ticket across all departments" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard icon={Ticket} label="Total tickets" value={t.total} to="/admin/tickets" />
        <StatCard icon={Inbox} label="Open" value={t.open} tone="sky" to="/admin/tickets/open" />
        <StatCard icon={Loader} label="In progress" value={t.inProgress} tone="indigo" to="/admin/tickets/in-progress" />
        <StatCard icon={Clock} label="Pending" value={t.pending} tone="amber" to="/admin/tickets/pending" />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={t.resolvedTotal ?? t.resolved}
          hint={t.resolved > 0 ? `${t.resolved} awaiting close` : t.resolvedTotal > 0 ? 'All closed' : undefined}
          tone="emerald"
          to="/admin/tickets?status=ResolvedHistory"
        />
        <StatCard icon={Archive} label="Closed" value={t.closed} tone="zinc" to="/admin/tickets/closed" />
      </div>
      <p className="mt-1.5 text-xs text-slate-400">
        Pending = Awaiting Information + On Hold · Resolved counts all resolved tickets (including those later closed)
      </p>
      {t.resolved > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <p>
            <span className="font-semibold">{t.resolved}</span> resolved ticket{t.resolved === 1 ? ' is' : 's are'} waiting for your verification and closure.
          </p>
          <Link to="/admin/tickets/resolved" className="font-semibold text-emerald-700 underline hover:text-emerald-900">
            Review &amp; close
          </Link>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Panel title="Tickets by status"><Donut data={s.byStatus} colors={STATUS_COLORS} /></Panel>
        <Panel title="Tickets by priority"><Donut data={s.byPriority} colors={PRIORITY_COLORS} /></Panel>
        <Panel title="Recent activity" className="max-h-[360px] overflow-y-auto"><ActivityList items={s.activity} /></Panel>
      </div>

      <Panel title="Tickets by department" className="mt-5">
        <div className="p-4">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={s.byDepartment}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="active" name="Active" stackId="a" fill="#2998d4" /><Bar dataKey="total" name="Total" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title="Recent tickets" className="mt-5" action={<Link to="/admin/tickets" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>}>
        <TicketTable tickets={recent} loading={false} />
      </Panel>
    </>
  );
}
