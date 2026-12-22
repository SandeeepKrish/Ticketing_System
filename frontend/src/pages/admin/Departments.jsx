import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Pencil, Plus, Power } from 'lucide-react';
import { toast } from 'sonner';
import api, { errMsg } from '../../services/api';
import { ConfirmDialog, Empty, Field, Loading, Modal, PageHeader, Spinner } from '../../components/ui';

function DeptForm({ open, dept, onClose, onSaved }) {
  const [f, setF] = useState({ name: '', code: '', description: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setErr(''); setF({ name: dept?.name || '', code: dept?.code || '', description: dept?.description || '' }); } }, [open, dept]);

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr('Enter a department name');
    setBusy(true);
    try {
      if (dept) await api.put(`/departments/${dept._id}`, f); else await api.post('/departments', f);
      toast.success(dept ? 'Department updated' : 'Department added');
      onSaved(); onClose();
    } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title={dept ? 'Edit department' : 'Add department'} size="max-w-md">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" required error={err}><input className="input" value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setErr(''); }} autoFocus /></Field>
        <Field label="Short code"><input className="input" maxLength={10} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></Field>
        <Field label="Description"><textarea className="input" rows={3} maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy && <Spinner className="!text-white" />}{dept ? 'Save changes' : 'Add department'}</button></div>
      </form>
    </Modal>
  );
}

export default function Departments() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ open: false, dept: null });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get('/departments').then((r) => setList(r.data.departments)).catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false)), []);
  useEffect(() => { load(); }, [load]);

  const toggle = async () => {
    setBusy(true);
    try { await api.put(`/departments/${confirm._id}`, { isActive: !confirm.isActive }); toast.success(confirm.isActive ? 'Department deactivated' : 'Department activated'); setConfirm(null); load(); }
    catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Department Management" subtitle="Each department has its own ticket view">
        <button className="btn-primary" onClick={() => setForm({ open: true, dept: null })}><Plus size={16} /> Add department</button>
      </PageHeader>
      {loading ? <Loading /> : !list.length ? <div className="card"><Empty title="No departments" /></div> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((d) => (
            <div key={d._id} className={`card flex flex-col p-5 ${d.isActive ? '' : 'opacity-70'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-lg bg-brand-50 text-brand-600"><Building2 size={20} /></div>
                  <div><h3 className="font-semibold text-slate-900">{d.name}</h3><p className="text-xs text-slate-500">{d.code || 'No code'}</p></div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${d.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{d.isActive ? 'Active' : 'Inactive'}</span>
              </div>
              <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500">{d.description || 'No description'}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <Link to={`/admin/tickets?department=${d._id}`} className="text-sm font-medium text-brand-600 hover:underline">{d.ticketCount} ticket{d.ticketCount === 1 ? '' : 's'}: view</Link>
                <div className="flex gap-1">
                  <button className="icon-btn" title="Edit" aria-label="Edit department" onClick={() => setForm({ open: true, dept: d })}><Pencil size={16} /></button>
                  <button className="icon-btn" title={d.isActive ? 'Deactivate' : 'Activate'} aria-label="Toggle active" onClick={() => setConfirm(d)}><Power size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <DeptForm open={form.open} dept={form.dept} onClose={() => setForm({ open: false, dept: null })} onSaved={load} />
      <ConfirmDialog open={!!confirm} busy={busy} danger={confirm?.isActive} onClose={() => setConfirm(null)} onConfirm={toggle}
        title={confirm?.isActive ? 'Deactivate department' : 'Activate department'} confirmText={confirm?.isActive ? 'Deactivate' : 'Activate'}
        message={confirm?.isActive ? `${confirm?.name} will no longer appear in the ticket form. Existing tickets stay visible.` : `${confirm?.name} will appear in the ticket form again.`} />
    </>
  );
}
