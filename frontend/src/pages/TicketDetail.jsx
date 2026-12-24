import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Paperclip, Pencil, Send } from 'lucide-react';
import { toast } from 'sonner';
import api, { errMsg } from '../services/api';
import { useAuth } from '../store/AuthContext';
import { useUI } from '../store/UIContext';
import { Empty, Field, Loading, Modal, PriorityBadge, Spinner, StatusBadge, TicketAgingBadge } from '../components/ui';
import { describe } from '../components/ActivityList';
import { PRIORITIES, STATUSES, STATUS_DOT, STATUS_STYLES } from '../utils/constants';
import { fmtDateTime, fmtSize, getTicketAging, initials } from '../utils/format';

function EditModal({ open, onClose, ticket, departments, onSaved }) {
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setF({ subject: ticket.subject, description: ticket.description, priority: ticket.priority, department: ticket.department._id }); }, [open, ticket]);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.subject.trim() || !f.description.trim()) return toast.error('Subject and description are required');
    setBusy(true);
    try { const { data } = await api.put(`/tickets/${ticket._id}`, f); onSaved(data); toast.success('Ticket updated'); onClose(); }
    catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title={`Edit ${ticket.ticketId}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Subject"><input className="input" value={f.subject || ''} maxLength={200} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Department"><select className="input" value={f.department || ''} onChange={(e) => setF({ ...f, department: e.target.value })}>{departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field>
          <Field label="Priority"><select className="input" value={f.priority || ''} onChange={(e) => setF({ ...f, priority: e.target.value })}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></Field>
        </div>
        <Field label="Description"><textarea className="input min-h-[120px]" value={f.description || ''} maxLength={5000} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy && <Spinner className="!text-white" />}Save changes</button></div>
      </form>
    </Modal>
  );
}

export default function TicketDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const { refreshKey, bump } = useUI();
  const admin = user.role === 'admin';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [status, setStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [assignee, setAssignee] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState('');
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => {
    api.get(`/tickets/${id}`).then((r) => { setData(r.data); setStatus(r.data.ticket.status); setAssignee(r.data.ticket.assignedTo?._id || ''); })
      .catch((e) => setError(errMsg(e, 'Unable to load this ticket')));
  }, [id]);
  useEffect(() => { load(); }, [load, refreshKey]);
  useEffect(() => {
    if (!admin) return;
    api.get('/users', { params: { isActive: true } }).then((r) => setStaff(r.data.users)).catch(() => {});
    api.get('/departments', { params: { active: true } }).then((r) => setDepartments(r.data.departments)).catch(() => {});
  }, [admin]);

  if (error) return <div className="card"><Empty title={error} action={<button className="btn-secondary mt-2" onClick={() => nav(-1)}>Go back</button>} /></div>;
  if (!data) return <Loading />;
  const { ticket: t, comments, history, permissions } = data;
  const canUpdateStatus = permissions ? permissions.canUpdateStatus : admin;
  const canAssign = permissions ? permissions.canAssign : admin;
  const canEdit = permissions ? permissions.canEdit : admin;
  const isDeptMember = Boolean(permissions?.isDepartmentMember);
  const isAssignee = Boolean(permissions?.isAssignee);
  const isCreator = permissions ? Boolean(permissions.isCreator) : t.createdBy?._id === user._id;
  const lockedByOther = Boolean(permissions?.lockedByOther);
  const canClaimOnAction = !admin && isDeptMember && !t.assignedTo;
  const isSolverReplying = !isCreator && (admin || isAssignee || isDeptMember);
  const willSetAwaiting = isSolverReplying && !['Awaiting Information', 'Resolved', 'Closed'].includes(t.status);
  const willResumeFromAwaiting = isCreator && t.status === 'Awaiting Information';
  const aging = getTicketAging(t);
  const showAging = t.status !== 'Closed' && aging >= 1;

  const apply = (res, msg) => { setData(res); setStatus(res.ticket.status); setAssignee(res.ticket.assignedTo?._id || ''); bump(); if (msg) toast.success(msg); };
  const run = async (key, fn, msg) => { setBusy(key); try { apply((await fn()).data, msg); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(''); } };

  const updateStatus = async () => {
    if (status === t.status) return toast.error('Choose a different status first');
    const willClaim = canClaimOnAction;
    await run(
      'status',
      () => api.patch(`/tickets/${t._id}/status`, { status, remarks }),
      willClaim ? `Ticket assigned to you & marked ${status}` : `Status changed to ${status}`
    );
    setRemarks('');
  };
  const doAssign = () => run('assign', () => api.patch(`/tickets/${t._id}/assign`, { assignedTo: assignee || null }), assignee ? 'Ticket assigned' : 'Ticket unassigned');
  const postComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    const willClaim = canClaimOnAction && !isCreator;
    const prevStatus = t.status;
    setBusy('comment');
    try {
      const { data: resData } = await api.post(`/tickets/${t._id}/comments`, { message: comment });
      const nextStatus = resData.ticket?.status;
      let msg = 'Comment added';
      if (willClaim && nextStatus === 'Awaiting Information' && prevStatus !== 'Awaiting Information') {
        msg = 'Comment posted, ticket assigned to you & set to Awaiting Information';
      } else if (nextStatus === 'Awaiting Information' && prevStatus !== 'Awaiting Information') {
        msg = 'Comment posted — status set to Awaiting Information';
      } else if (prevStatus === 'Awaiting Information' && nextStatus && nextStatus !== 'Awaiting Information') {
        msg = `Reply posted — status restored to ${nextStatus}`;
      } else if (willClaim) {
        msg = 'Comment posted & ticket assigned to you';
      }
      apply(resData, msg);
      setComment('');
    } catch (x) {
      toast.error(errMsg(x));
    } finally {
      setBusy('');
    }
  };
  const download = async (a) => {
    try {
      const r = await api.get(`/tickets/${t._id}/attachments/${a.filename}`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const el = document.createElement('a'); el.href = url; el.download = a.originalName; el.click(); URL.revokeObjectURL(url);
    } catch (x) { toast.error(errMsg(x, 'Download failed')); }
  };

  const sameDept = staff.filter((u) => u.department?._id === t.department._id);
  const others = staff.filter((u) => u.department?._id !== t.department._id);
  const closedForUser = permissions ? !permissions.canComment : (t.status === 'Closed' && !admin);

  return (
    <>
      <button className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600" onClick={() => nav(-1)}><ArrowLeft size={16} /> Back</button>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-brand-600">{t.ticketId}</p>
                <h1 className="mt-0.5 break-words text-xl font-semibold text-slate-900">{t.subject}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isAssignee && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">Assigned to you</span>}
                {!isAssignee && isDeptMember && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200">{t.department?.name} team</span>}
                <PriorityBadge priority={t.priority} />
                <StatusBadge status={t.status} />
                {canEdit && <button className="icon-btn" title="Edit ticket" aria-label="Edit ticket" onClick={() => setEditing(true)}><Pencil size={16} /></button>}
              </div>
            </div>
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{t.description}</p>
            {t.attachments?.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="mb-2 text-sm font-medium text-slate-700">Attachments</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {t.attachments.map((a) => (
                    <li key={a.filename}><button onClick={() => download(a)} className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-brand-300 hover:bg-brand-50/50">
                      <Paperclip size={15} className="shrink-0 text-slate-400" /><span className="min-w-0 flex-1 truncate">{a.originalName}</span><span className="text-xs text-slate-400">{fmtSize(a.size)}</span><Download size={15} className="text-brand-500" />
                    </button></li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Comments ({comments.length})</h2>
            {comments.length === 0 && <p className="mb-4 text-sm text-slate-500">No comments yet. Add details or answer questions here.</p>}
            <ul className="mb-4 space-y-4">
              {comments.map((c) => (
                <li key={c._id} className="flex gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">{initials(c.author?.name)}</div>
                  <div className="min-w-0 flex-1 rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-sm"><span className="font-semibold">{c.author?.name}</span>{c.author?.role === 'admin' && <span className="ml-2 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700">Admin</span>}<span className="ml-2 text-xs text-slate-400">{fmtDateTime(c.createdAt)}</span></p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{c.message}</p>
                  </div>
                </li>
              ))}
            </ul>
            {closedForUser ? <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">This ticket is closed. Raise a new ticket if you need more help.</p> : (
              <div className="space-y-2">
                {willResumeFromAwaiting && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    This ticket is <span className="font-semibold">Awaiting Information</span> from you. Post your reply below to automatically move it back to <span className="font-semibold">{t.previousStatus || 'its previous status'}</span>.
                  </p>
                )}
                {willSetAwaiting && (
                  <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800">
                    Posting a comment will set this ticket to <span className="font-semibold">Awaiting Information</span> until <span className="font-semibold">{t.createdBy?.name || 'the creator'}</span> replies.
                  </p>
                )}
                <form onSubmit={postComment} className="flex flex-col gap-2 sm:flex-row">
                  <textarea className="input min-h-[44px] flex-1" rows={2} maxLength={2000} placeholder={willResumeFromAwaiting ? 'Write your reply to resume this ticket' : 'Add a comment or more information'} value={comment} onChange={(e) => setComment(e.target.value)} />
                  <button className="btn-primary self-end" disabled={busy === 'comment' || !comment.trim()}>{busy === 'comment' ? <Spinner className="!text-white" /> : <Send size={16} />}{willResumeFromAwaiting ? 'Reply' : 'Post'}</button>
                </form>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-semibold">History</h2>
            <ol className="relative space-y-4 border-l border-slate-200 pl-5">
              {history.map((h) => (
                <li key={h._id} className="relative">
                  <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-500 ring-1 ring-brand-200" />
                  <p className="text-sm text-slate-700"><span className="font-medium">{h.updatedBy?.name}</span> {describe(h)}</p>
                  {h.remarks && h.action === 'status_change' && <p className="mt-0.5 text-sm italic text-slate-500">"{h.remarks}"</p>}
                  <p className="text-xs text-slate-400">{fmtDateTime(h.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Details</h2>
            <dl className="space-y-3 text-sm">
              {[['Department', t.department?.name], ['Raised by', t.createdBy?.name], ['Assigned to', t.assignedTo?.name || 'Unassigned'], ['Previous status', t.status === 'Awaiting Information' && t.previousStatus ? t.previousStatus : null], ['Created', fmtDateTime(t.createdAt)], ['Last updated', fmtDateTime(t.updatedAt)], ['Resolved', t.resolvedAt ? fmtDateTime(t.resolvedAt) : null], ['Closed', t.closedAt ? fmtDateTime(t.closedAt) : null], [t.status === 'Closed' && t.closedAt && aging >= 1 ? 'Closed after' : null, t.status === 'Closed' && t.closedAt && aging >= 1 ? `${aging} day${aging === 1 ? '' : 's'}` : null]]
                .filter(([k, v]) => k && v).map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
              {showAging && (
                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <dt className="font-medium text-slate-700">Ticket Aging</dt>
                  <dd><TicketAgingBadge days={aging} label="" status={t.status} /></dd>
                </div>
              )}
            </dl>
          </section>

          {canUpdateStatus && (
            <section className="card space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">Update status</h2>
                {isAssignee ? (
                  <span className="text-xs font-medium text-brand-600">Your task</span>
                ) : isDeptMember ? (
                  <span className="text-xs font-medium text-brand-600">{t.department?.name} access</span>
                ) : null}
              </div>
              {admin && t.status === 'Resolved' && (
                <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  <p>This ticket is resolved and waiting to be closed. Closing it will keep it counted in your Resolved total.</p>
                  <button
                    type="button"
                    disabled={busy === 'status'}
                    onClick={async () => {
                      await run('status', () => api.patch(`/tickets/${t._id}/status`, { status: 'Closed', remarks }), 'Ticket closed (still tracked in Resolved)');
                      setRemarks('');
                    }}
                    className="btn w-full bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                  >
                    {busy === 'status' && <Spinner className="!text-white" />}
                    Close ticket
                  </button>
                </div>
              )}
              {canClaimOnAction && (
                <p className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">
                  This ticket is unassigned. Updating its status or replying will automatically assign it to you.
                </p>
              )}
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick status selection">
                {STATUSES.map((s) => {
                  const selected = status === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition ${
                        selected ? `${STATUS_STYLES[s]} ring-2` : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[s]}`} />
                      {s}
                    </button>
                  );
                })}
              </div>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="New status">
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <textarea className="input" rows={2} maxLength={500} placeholder="Remarks (optional, saved in history)" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              <button className="btn-primary w-full" onClick={updateStatus} disabled={busy === 'status' || status === t.status}>{busy === 'status' && <Spinner className="!text-white" />}{canClaimOnAction ? 'Claim & update status' : 'Update status'}</button>
            </section>
          )}
          {lockedByOther && (
            <section className="card space-y-2 p-5">
              <h2 className="font-semibold">Handled by {t.assignedTo?.name}</h2>
              <p className="text-sm text-slate-600">
                This ticket is already assigned to <span className="font-medium text-slate-800">{t.assignedTo?.name}</span>.
                You can view updates and add comments, while {t.assignedTo?.name} or an administrator updates its status.
              </p>
            </section>
          )}
          {canAssign && (
            <section className="card space-y-3 p-5">
              <h2 className="font-semibold">Assign to employee</h2>
              <select className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-label="Assignee">
                <option value="">Unassigned</option>
                {sameDept.length > 0 && <optgroup label={`${t.department.name} team`}>{sameDept.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}</optgroup>}
                {others.length > 0 && <optgroup label="Other employees">{others.map((u) => <option key={u._id} value={u._id}>{u.name}{u.department ? ` (${u.department.name})` : ''}</option>)}</optgroup>}
              </select>
              <button className="btn-secondary w-full" onClick={doAssign} disabled={busy === 'assign' || assignee === (t.assignedTo?._id || '')}>{busy === 'assign' && <Spinner />}Save assignment</button>
            </section>
          )}
        </aside>
      </div>
      {canEdit && <EditModal open={editing} onClose={() => setEditing(false)} ticket={t} departments={departments} onSaved={(res) => apply(res)} />}
    </>
  );
}
