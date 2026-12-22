import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import api, { errMsg } from '../../services/api';
import { Loading, PageHeader } from '../../components/ui';
import { downloadTicketsCsv } from '../../utils/csv';
import { PRIORITY_COLORS, STATUS_COLORS } from '../../utils/constants';
import { Donut, Panel } from './Dashboard';

const Bar = ({ value, total, color }) => (
  <div className="h-2 w-full rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${total ? (value / total) * 100 : 0}%`, background: color }} /></div>
);

export default function Reports() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/tickets/stats/summary').then((r) => setS(r.data)).catch((e) => toast.error(errMsg(e))); }, []);

  const exportAll = async () => {
    try { const { data } = await api.get('/tickets', { params: { limit: 1000 } }); downloadTicketsCsv(data.tickets, 'all-tickets'); toast.success(`Exported ${data.tickets.length} tickets`); }
    catch (e) { toast.error(errMsg(e)); }
  };
  if (!s) return <Loading />;
  const total = s.totals.total;
  const doneCount = s.totals.done ?? (s.totals.resolved + s.totals.closed);
  const resolvedPct = total ? Math.round((doneCount / total) * 100) : 0;

  return (
    <>
      <PageHeader title="Reports & Analytics" subtitle={`${total} tickets in total. ${resolvedPct}% resolved or closed`}>
        <button className="btn-primary" onClick={exportAll}><Download size={16} /> Export all tickets (CSV)</button>
      </PageHeader>
      <Panel title="Tickets raised vs. resolved (last 6 months)">
        <div className="p-4">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={s.trend}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="created" name="Raised" stroke="#2998d4" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="resolved" name="Resolved or closed" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Status distribution"><Donut data={s.byStatus} colors={STATUS_COLORS} /></Panel>
        <Panel title="Priority distribution"><Donut data={s.byPriority} colors={PRIORITY_COLORS} /></Panel>
      </div>
      <Panel title="Department workload" className="mt-5">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr><th className="th">Department</th><th className="th">Total</th><th className="th">Active</th><th className="th">Closed or resolved</th><th className="th w-1/3">Share of all tickets</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {s.byDepartment.map((d) => (
                <tr key={d.id}><td className="td font-medium">{d.name}</td><td className="td">{d.total}</td><td className="td">{d.active}</td><td className="td">{d.total - d.active}</td><td className="td"><Bar value={d.total} total={total} color="#2998d4" /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
