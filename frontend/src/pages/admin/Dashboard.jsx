import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Archive, CheckCircle2, Inbox, Loader, MessageSquareMore, PauseCircle, Ticket, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import api, { errMsg } from '../../services/api';
import { useUI } from '../../store/UIContext';
import { Empty, Loading, PageHeader, PriorityBadge, StatCard, StatusBadge, TicketAgingBadge } from '../../components/ui';
import TicketTable from '../../components/TicketTable';
import ActivityList from '../../components/ActivityList';
import { PRIORITY_COLORS, STATUS_COLORS } from '../../utils/constants';
import { getTicketAging } from '../../utils/format';

export const Panel = ({ title, action, accentColor, children, className = '' }) => (
  <section className={`card relative overflow-hidden transition-shadow duration-300 hover:shadow-md ${className}`}>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-0.5 transition-all duration-300 ease-out"
      style={{ backgroundColor: accentColor || 'transparent', opacity: accentColor ? 1 : 0 }}
    />
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
      <div className="min-w-0 font-semibold text-slate-800">{title}</div>
      {action}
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

const renderActiveSlice = (props) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        stroke="#fff"
        strokeWidth={2}
        style={{
          filter: `drop-shadow(0 4px 10px ${fill}55)`,
          transition: 'all 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </g>
  );
};

export const Donut = ({ data, colors, activeName, onHover, onSelect }) => {
  const shown = useMemo(() => data.filter((d) => d.value > 0), [data]);
  if (!shown.length) return <p className="py-16 text-center text-sm text-slate-500">No data yet</p>;
  const interactive = Boolean(onHover || onSelect);
  const activeIndex = activeName ? shown.findIndex((d) => d.name === activeName) : -1;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={shown}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={88}
          paddingAngle={2}
          activeIndex={activeIndex >= 0 ? activeIndex : undefined}
          activeShape={activeIndex >= 0 ? renderActiveSlice : undefined}
          animationDuration={550}
          animationEasing="ease-out"
          onMouseEnter={onHover ? (entry) => entry?.name && onHover(entry.name) : undefined}
          onClick={onSelect ? (entry) => entry?.name && onSelect(entry.name) : undefined}
          className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
        >
          {shown.map((d) => {
            const isActive = activeName === d.name;
            const dimmed = Boolean(activeName && !isActive);
            return (
              <Cell
                key={d.name}
                fill={colors[d.name]}
                fillOpacity={dimmed ? 0.32 : 1}
                stroke="#fff"
                strokeWidth={1.5}
                className="donut-cell"
              />
            );
          })}
        </Pie>
        <Tooltip
          contentStyle={{
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: '0 8px 24px -8px rgba(15, 23, 42, 0.16)',
            fontSize: 12,
            padding: '6px 10px',
          }}
        />
        <Legend
          iconType="circle"
          wrapperStyle={{ fontSize: 12, cursor: interactive ? 'pointer' : 'default' }}
          onMouseEnter={onHover ? (entry) => entry?.value && onHover(entry.value) : undefined}
          onClick={onSelect ? (entry) => entry?.value && onSelect(entry.value) : undefined}
          formatter={(value) => (
            <span
              className="transition-opacity duration-200"
              style={{
                opacity: activeName && activeName !== value ? 0.45 : 1,
                fontWeight: activeName === value ? 600 : 400,
              }}
            >
              {value}
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};

function TicketPreviewList({ tickets, filterType }) {
  const nav = useNavigate();
  if (!tickets.length) return <Empty title="No matching tickets" />;
  return (
    <ul className="divide-y divide-slate-100">
      {tickets.map((tk) => {
        const aging = getTicketAging(tk);
        const showAging = tk.status !== 'Closed' && aging >= 1;
        return (
          <li key={tk._id}>
            <button
              type="button"
              onClick={() => nav(`/tickets/${tk._id}`)}
              className="flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors duration-150 hover:bg-brand-50/70"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-brand-600">{tk.ticketId}</span>
                {filterType === 'priority' ? (
                  <StatusBadge status={tk.status} />
                ) : (
                  <PriorityBadge priority={tk.priority} />
                )}
              </div>
              <p className="line-clamp-1 text-sm font-medium text-slate-800">{tk.subject}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="truncate">
                  {tk.department?.name || '-'} · {tk.assignedTo?.name || 'Unassigned'}
                </span>
                {showAging && <TicketAgingBadge days={aging} label="Aging:" status={tk.status} />}
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminDashboard() {
  const nav = useNavigate();
  const { refreshKey } = useUI();
  const [s, setS] = useState(null);
  const [allTickets, setAllTickets] = useState([]);
  const [preview, setPreview] = useState(null); // { type: 'status' | 'priority', value: string }
  const scrollRef = useRef(null);

  useEffect(() => {
    Promise.all([api.get('/tickets/stats/summary'), api.get('/tickets', { params: { limit: 1000 } })])
      .then(([a, b]) => {
        setS(a.data);
        setAllTickets(b.data.tickets || []);
      })
      .catch((e) => toast.error(errMsg(e)));
  }, [refreshKey]);

  const setPreviewSmooth = (next) => {
    setPreview((prev) => {
      if (prev && next && prev.type === next.type && prev.value === next.value) return prev;
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      return next;
    });
  };

  const previewTickets = useMemo(() => {
    if (!preview) return [];
    if (preview.type === 'priority') {
      return allTickets.filter((tk) => tk.priority === preview.value);
    }
    if (preview.value === 'Resolved') {
      return allTickets.filter((tk) => tk.status === 'Resolved' || (tk.status === 'Closed' && tk.resolvedAt));
    }
    return allTickets.filter((tk) => tk.status === preview.value);
  }, [allTickets, preview]);

  const byStatusCount = useMemo(
    () => Object.fromEntries((s?.byStatus || []).map((x) => [x.name, x.value])),
    [s?.byStatus]
  );

  const t = s?.totals;
  const resolvedCount = t ? (t.resolvedTotal ?? t.resolved ?? byStatusCount['Resolved'] ?? 0) : 0;

  const statusChartData = useMemo(
    () => (s?.byStatus || []).map((item) => (item.name === 'Resolved' ? { ...item, value: resolvedCount } : item)),
    [s?.byStatus, resolvedCount]
  );

  if (!s) return <Loading />;
  const recent = allTickets.slice(0, 6);
  const openCount = t.open ?? byStatusCount['Open'] ?? 0;
  const inProgressCount = t.inProgress ?? byStatusCount['Work In Progress'] ?? 0;
  const awaitingInfoCount = t.awaitingInfo ?? byStatusCount['Awaiting Information'] ?? 0;
  const onHoldCount = t.onHold ?? byStatusCount['On Hold'] ?? 0;
  const closedCount = t.closed ?? byStatusCount['Closed'] ?? 0;

  const previewColor = preview
    ? (preview.type === 'status' ? STATUS_COLORS[preview.value] : PRIORITY_COLORS[preview.value])
    : null;
  const previewLink = preview
    ? (preview.type === 'status'
        ? STATUS_LINKS[preview.value] || '/admin/tickets'
        : `/admin/tickets?priority=${encodeURIComponent(preview.value)}`)
    : null;
  const panelKey = preview ? `${preview.type}:${preview.value}` : 'activity';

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
        <Panel
          title="Tickets by status"
          accentColor={preview?.type === 'status' ? previewColor : null}
          className="flex h-[360px] flex-col"
        >
          <div className="flex flex-1 items-center">
            <Donut
              data={statusChartData}
              colors={STATUS_COLORS}
              activeName={preview?.type === 'status' ? preview.value : null}
              onHover={(name) => setPreviewSmooth({ type: 'status', value: name })}
              onSelect={(name) => {
                const target = STATUS_LINKS[name];
                if (target) nav(target);
              }}
            />
          </div>
        </Panel>
        <Panel
          title="Tickets by priority"
          accentColor={preview?.type === 'priority' ? previewColor : null}
          className="flex h-[360px] flex-col"
        >
          <div className="flex flex-1 items-center">
            <Donut
              data={s.byPriority}
              colors={PRIORITY_COLORS}
              activeName={preview?.type === 'priority' ? preview.value : null}
              onHover={(name) => setPreviewSmooth({ type: 'priority', value: name })}
              onSelect={(name) => nav(`/admin/tickets?priority=${encodeURIComponent(name)}`)}
            />
          </div>
        </Panel>
        <Panel
          accentColor={previewColor}
          title={
            preview ? (
              <span key={panelKey} className="animate-panel-swap flex items-center gap-2 truncate">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: previewColor }} />
                <span className="truncate">{preview.value} Tickets</span>
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
                  {previewTickets.length}
                </span>
              </span>
            ) : (
              <span key="activity" className="animate-panel-swap block">Live Activity &amp; Tickets</span>
            )
          }
          action={
            preview ? (
              <div className="flex shrink-0 items-center gap-2">
                {previewLink && (
                  <Link to={previewLink} className="text-xs font-medium text-brand-600 transition-colors hover:text-brand-700 hover:underline">
                    View all
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewSmooth(null)}
                  title="Back to activity"
                  aria-label="Back to recent activity"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={15} />
                </button>
              </div>
            ) : null
          }
          className="flex h-[360px] flex-col"
        >
          <div ref={scrollRef} className="smooth-scroll flex-1 overflow-y-auto">
            <div key={panelKey} className="animate-panel-swap">
              {preview ? (
                <TicketPreviewList tickets={previewTickets} filterType={preview.type} />
              ) : (
                <ActivityList items={s.activity} />
              )}
            </div>
          </div>
        </Panel>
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
