import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Archive, CheckCircle2, Inbox, Loader, MessageSquareMore, PauseCircle, Ticket } from 'lucide-react';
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

const STATUS_LINKS = {
  Open: '/admin/tickets/open',
  'Work In Progress': '/admin/tickets/in-progress',
  'Awaiting Information': '/admin/tickets/awaiting-information',
  'On Hold': '/admin/tickets/on-hold',
  Resolved: '/admin/tickets?status=ResolvedHistory',
  Closed: '/admin/tickets/closed',
};

export const Donut = ({ data, colors, onSelect }) => {
  const shown = data.filter((d) => d.value > 0);
  if (!shown.length) return <p className="py-16 text-center text-sm text-slate-500">No data yet</p>;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={shown}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={90}
          paddingAngle={2}
          onClick={onSelect ? (entry) => onSelect(entry?.name) : undefined}
          className={onSelect ? 'cursor-pointer' : undefined}
        >
          {shown.map((d) => <Cell key={d.name} fill={colors[d.name]} />)}
        </Pie>
        <Tooltip />
        <Legend
          iconType="circle"
          wrapperStyle={{ fontSize: 12, cursor: onSelect ? 'pointer' : 'default' }}
          onClick={onSelect ? (entry) => onSelect(entry?.value) : undefined}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default function AdminDashboard() {
  const nav = useNavigate();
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
  const byStatusCount = Object.fromEntries((s.byStatus || []).map((x) => [x.name, x.value]));
  const openCount = t.open ?? byStatusCount['Open'] ?? 0;
  const inProgressCount = t.inProgress ?? byStatusCount['Work In Progress'] ?? 0;
  const awaitingInfoCount = t.awaitingInfo ?? byStatusCount['Awaiting Information'] ?? 0;
  const onHoldCount = t.onHold ?? byStatusCount['On Hold'] ?? 0;
  const closedCount = t.closed ?? byStatusCount['Closed'] ?? 0;
  const resolvedCount = t.resolvedTotal ?? t.resolved ?? byStatusCount['Resolved'] ?? 0;
  const statusChartData = s.byStatus.map((item) =>
    item.name === 'Resolved' ? { ...item, value: resolvedCount } : item
  );
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live overview of every ticket across all departments" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Ticket} label="Total tickets" value={t.total} to="/admin/tickets" />
        <StatCard icon={Inbox} label="Open" value={openCount} tone="sky" to="/admin/tickets/open" />
        <StatCard icon={Loader} label="Work In Progress" value={inProgressCount} tone="indigo" to="/admin/tickets/in-progress" />
        <StatCard icon={MessageSquareMore} label="Awaiting Information" value={awaitingInfoCount} tone="amber" to="/admin/tickets/awaiting-information" />
        <StatCard icon={PauseCircle} label="On Hold" value={onHoldCount} tone="slate" to="/admin/tickets/on-hold" />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={resolvedCount}
          hint={t.resolved > 0 ? `${t.resolved} awaiting close` : resolvedCount > 0 ? 'All closed' : undefined}
          tone="emerald"
          to="/admin/tickets?status=ResolvedHistory"
        />
        <StatCard icon={Archive} label="Closed" value={closedCount} tone="zinc" to="/admin/tickets/closed" />
      </div>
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
        <Panel title="Tickets by status">
          <Donut
            data={statusChartData}
            colors={STATUS_COLORS}
            onSelect={(name) => {
              const target = STATUS_LINKS[name];
              if (target) nav(target);
            }}
          />
        </Panel>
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
