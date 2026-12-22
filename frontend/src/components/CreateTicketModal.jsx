import { useEffect, useRef, useState } from 'react';
import { Paperclip, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import api, { errMsg } from '../services/api';
import { useAuth } from '../store/AuthContext';
import { useUI } from '../store/UIContext';
import { hasMenu, PRIORITIES } from '../utils/constants';
import { fmtSize } from '../utils/format';
import { Field, Modal, Spinner } from './ui';

const EMPTY = { subject: '', department: '', priority: 'Medium', description: '' };
const MAX = 2 * 1024 * 1024;

export default function CreateTicketModal() {
  const { user } = useAuth();
  const { createOpen, closeCreate, bump } = useUI();
  const canCreate = hasMenu(user, 'create_ticket');
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!createOpen || !canCreate) return;
    setForm(EMPTY); setFiles([]); setErrors({});
    api.get('/departments', { params: { active: true } }).then((r) => setDepartments(r.data.departments)).catch((e) => toast.error(errMsg(e)));
  }, [createOpen, canCreate]);

  if (!canCreate) return null;

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: '' })); };

  const addFiles = (list) => {
    const next = [...files];
    for (const f of list) {
      if (f.size > MAX) { toast.error(`${f.name} is larger than 2 MB`); continue; }
      if (next.length >= 5) { toast.error('You can attach up to 5 files'); break; }
      next.push(f);
    }
    setFiles(next);
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.subject.trim()) er.subject = 'Enter a subject';
    if (!form.department) er.department = 'Select a department';
    if (!form.priority) er.priority = 'Select a priority';
    if (!form.description.trim()) er.description = 'Describe the issue';
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append('attachments', f));
      const { data } = await api.post('/tickets', fd);
      toast.success(`Ticket ${data.ticket.ticketId} created`);
      bump();
      closeCreate();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={createOpen} onClose={closeCreate} title="Create ticket" size="max-w-2xl">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Subject" required error={errors.subject}>
          <input className="input" value={form.subject} onChange={set('subject')} maxLength={200} placeholder="Short summary of the issue" autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Department" required error={errors.department}>
            <select className="input" value={form.department} onChange={set('department')}>
              <option value="">Select department</option>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="Priority" required error={errors.priority}>
            <select className="input" value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Description" required error={errors.description}>
          <textarea className="input min-h-[120px] resize-y" value={form.description} onChange={set('description')} maxLength={5000} placeholder="What happened? Include location, machine or system name, and what you expected." />
        </Field>

        <div>
          <label className="label">Attachments <span className="font-normal text-slate-400">(optional)</span></label>
          <div role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles([...e.dataTransfer.files]); }}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-5 text-center transition ${drag ? 'border-brand-500 bg-brand-50' : 'border-brand-200 bg-brand-50/40 hover:bg-brand-50'}`}>
            <UploadCloud className="text-brand-500" />
            <span className="text-sm font-semibold text-brand-600">Upload or drag and drop</span>
            <span className="text-xs text-slate-500">Up to 5 files, 2 MB each. Images, PDF, Word, Excel, CSV, TXT</span>
          </div>
          <input ref={inputRef} type="file" multiple hidden onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }}
            accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" />
          {files.length > 0 && (
            <ul className="mt-2 space-y-1">
              {files.map((f, i) => (
                <li key={i} className="flex items-center gap-2 rounded-md bg-slate-50 px-3 py-1.5 text-sm">
                  <Paperclip size={14} className="text-slate-400" />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="text-xs text-slate-400">{fmtSize(f.size)}</span>
                  <button type="button" className="text-slate-400 hover:text-red-500" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-secondary" onClick={closeCreate}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="!text-white" />}Submit ticket</button>
        </div>
      </form>
    </Modal>
  );
}
