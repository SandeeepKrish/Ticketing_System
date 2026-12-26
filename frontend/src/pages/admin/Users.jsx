import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Pencil, Plus, Power, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import api, { errMsg } from '../../services/api';
import { ConfirmDialog, Empty, Field, Loading, Modal, PageHeader, Spinner } from '../../components/ui';
import { ALL_USER_MENU_KEYS, DEFAULT_USER_MENU_KEYS, USER_MENU_OPTIONS } from '../../utils/constants';
import { fmtDate, initials } from '../../utils/format';

const BLANK = { name: '', username: '', email: '', password: '', role: 'user', department: '', designation: '', phone: '', allowedMenus: [...DEFAULT_USER_MENU_KEYS] };

function UserForm({ open, onClose, user, departments, onSaved }) {
  const edit = !!user;
  const [f, setF] = useState(BLANK);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErr({});
    setF(
      user
        ? {
            ...BLANK,
            name: user.name,
            username: user.username,
            email: user.email || '',
            role: user.role,
            department: user.department?._id || '',
            designation: user.designation || '',
            phone: user.phone || '',
            allowedMenus: Array.isArray(user.allowedMenus) ? [...user.allowedMenus] : [...DEFAULT_USER_MENU_KEYS],
          }
        : { ...BLANK, allowedMenus: [...DEFAULT_USER_MENU_KEYS] }
    );
  }, [open, user]);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); };
  const toggleMenu = (key) => {
    setF((prev) => {
      const has = prev.allowedMenus.includes(key);
      return {
        ...prev,
        allowedMenus: has ? prev.allowedMenus.filter((k) => k !== key) : [...prev.allowedMenus, key],
      };
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = 'Enter the full name';
    if (!edit && !/^[a-zA-Z0-9._-]{3,50}$/.test(f.username)) er.username = '3-50 characters: letters, numbers, . _ -';
    if (!edit && f.password.length < 8) er.password = 'Use at least 8 characters';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = {
        name: f.name,
        email: f.email,
        role: f.role,
        department: f.department || null,
        designation: f.designation,
        phone: f.phone,
        allowedMenus: f.role === 'admin' ? [...ALL_USER_MENU_KEYS] : f.allowedMenus,
      };
      if (edit) await api.put(`/users/${user._id}`, body);
      else await api.post('/users', { ...body, username: f.username, password: f.password });
      toast.success(edit ? 'User updated' : 'User created');
      onSaved();
      onClose();
    } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={edit ? `Edit ${user.name}` : 'Add user'}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Full name" required error={err.name}><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Username" required error={err.username}><input className="input" value={f.username} onChange={set('username')} disabled={edit} autoComplete="off" /></Field>
        {!edit && <Field label="Initial password" required error={err.password}><input type="text" className="input" value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>}
        <Field label="Email" error={err.email}><input type="email" className="input" value={f.email} onChange={set('email')} /></Field>
        <Field label="Role"><select className="input" value={f.role} onChange={set('role')}><option value="user">Employee</option><option value="admin">Administrator</option></select></Field>
        <Field label="Department"><select className="input" value={f.department} onChange={set('department')}><option value="">None</option>{departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field>
        <Field label="Designation"><input className="input" value={f.designation} onChange={set('designation')} /></Field>
        <Field label="Phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
        {f.role === 'user' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-800">Sidebar Menu Access</p>
                <p className="text-xs text-slate-500">Choose which menus this employee can see and access.</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium">
                <button type="button" className="text-brand-600 hover:underline" onClick={() => setF((prev) => ({ ...prev, allowedMenus: [...ALL_USER_MENU_KEYS] }))}>
                  Select all
                </button>
                <span className="text-slate-300">|</span>
                <button type="button" className="text-slate-500 hover:text-slate-700 hover:underline" onClick={() => setF((prev) => ({ ...prev, allowedMenus: [] }))}>
                  Clear all
                </button>
              </div>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {USER_MENU_OPTIONS.map((m) => {
                const checked = f.allowedMenus.includes(m.key);
                return (
                  <label
                    key={m.key}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition ${
                      checked ? 'border-brand-300 bg-white shadow-sm' : 'border-slate-200 bg-white/60 hover:bg-white'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMenu(m.key)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-500 focus:ring-brand-500"
                    />
                    <span className="min-w-0 leading-tight">
                      <span className="block text-sm font-medium text-slate-800">{m.label}</span>
                      <span className="block text-xs text-slate-500">{m.description}</span>
                      {m.key === 'department_tickets' && checked && !f.department && (
                        <span className="mt-0.5 block text-[11px] text-amber-600">Select a department above to show this queue.</span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
            {f.allowedMenus.length === 0 && (
              <p className="mt-2.5 text-xs font-medium text-amber-700">No menus selected — this user will see a "No menu access" notice after signing in.</p>
            )}
          </div>
        )}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy && <Spinner className="!text-white" />}{edit ? 'Save changes' : 'Create user'}</button>
        </div>
      </form>
    </Modal>
  );
}

function ResetPassword({ user, onClose }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setPw(''), [user]);
  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return toast.error('Password must be at least 8 characters');
    setBusy(true);
    try { await api.put(`/users/${user._id}`, { password: pw }); toast.success(`Password reset for ${user.name}`); onClose(); }
    catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!user} onClose={onClose} title={`Reset password: ${user?.name}`} size="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password"><input className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" autoFocus /></Field>
        <p className="text-xs text-slate-500">Share the new password with the employee securely and ask them to change it from their Profile page.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy && <Spinner className="!text-white" />}Reset password</button></div>
      </form>
    </Modal>
  );
}

export default function Users() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [form, setForm] = useState({ open: false, user: null });
  const [reset, setReset] = useState(null);
  const [confirm, setConfirm] = useState(null); // {type:'toggle'|'delete', user}
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/users', { params: { search, role } }).then((r) => setUsers(r.data.users)).catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false));
  }, [search, role]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api.get('/departments').then((r) => setDepartments(r.data.departments)); }, []);

  const runConfirm = async () => {
    setBusy(true);
    try {
      const { type, user } = confirm;
      if (type === 'toggle') { await api.put(`/users/${user._id}`, { isActive: !user.isActive }); toast.success(user.isActive ? 'User deactivated' : 'User activated'); }
      else { await api.delete(`/users/${user._id}`, { params: { permanent: true } }); toast.success('User deleted'); }
      setConfirm(null); load();
    } catch (x) { toast.error(errMsg(x)); setConfirm(null); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Users Management" subtitle="Create employee accounts, reset passwords and control access">
        <button className="btn-primary" onClick={() => setForm({ open: true, user: null })}><Plus size={16} /> Add user</button>
      </PageHeader>
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search name, username or email" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option value="admin">Administrators</option><option value="user">Employees</option></select>
      </div>
      <div className="card overflow-hidden">
        {loading ? <Loading /> : !users.length ? <Empty title="No users found" /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead><tr><th className="th">User</th><th className="th">Username</th><th className="th">Role</th><th className="th">Department</th><th className="th">Menus</th><th className="th">Status</th><th className="th">Last login</th><th className="th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const totalMenus = ALL_USER_MENU_KEYS.length;
                  const menuCount = u.role === 'admin' ? totalMenus : (Array.isArray(u.allowedMenus) ? u.allowedMenus.length : totalMenus);
                  return (
                  <tr key={u._id} className="hover:bg-slate-50/60">
                    <td className="td"><div className="flex items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">{initials(u.name)}</div><div><p className="font-medium text-slate-800">{u.name}</p><p className="text-xs text-slate-500">{u.email || u.designation || ''}</p></div></div></td>
                    <td className="td text-slate-600">{u.username}</td>
                    <td className="td"><span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${u.role === 'admin' ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>{u.role === 'admin' ? 'Administrator' : 'Employee'}</span></td>
                    <td className="td">{u.department?.name || '-'}</td>
                    <td className="td whitespace-nowrap">
                      {u.role === 'admin' ? (
                        <span className="rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">All menus</span>
                      ) : menuCount === 0 ? (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">None</span>
                      ) : menuCount === totalMenus ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">All ({totalMenus})</span>
                      ) : (
                        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">{menuCount} of {totalMenus}</span>
                      )}
                    </td>
                    <td className="td"><span className={`inline-flex items-center gap-1.5 text-xs font-medium ${u.isActive ? 'text-emerald-700' : 'text-slate-500'}`}><span className={`h-1.5 w-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />{u.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="td whitespace-nowrap text-slate-500">{u.lastLogin ? fmtDate(u.lastLogin) : 'Never'}</td>
                    <td className="td"><div className="flex justify-end gap-1">
                      <button className="icon-btn" title="Edit" aria-label="Edit user" onClick={() => setForm({ open: true, user: u })}><Pencil size={16} /></button>
                      <button className="icon-btn" title="Reset password" aria-label="Reset password" onClick={() => setReset(u)}><KeyRound size={16} /></button>
                      <button className="icon-btn" title={u.isActive ? 'Deactivate' : 'Activate'} aria-label="Toggle active" onClick={() => setConfirm({ type: 'toggle', user: u })}><Power size={16} /></button>
                      <button className="icon-btn hover:!text-red-600" title="Delete" aria-label="Delete user" onClick={() => setConfirm({ type: 'delete', user: u })}><Trash2 size={16} /></button>
                    </div></td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <UserForm open={form.open} user={form.user} departments={departments.filter((d) => d.isActive)} onClose={() => setForm({ open: false, user: null })} onSaved={load} />
      <ResetPassword user={reset} onClose={() => setReset(null)} />
      <ConfirmDialog open={!!confirm} busy={busy} danger={confirm?.type === 'delete' || confirm?.user?.isActive} onClose={() => setConfirm(null)} onConfirm={runConfirm}
        title={confirm?.type === 'delete' ? 'Delete user' : confirm?.user?.isActive ? 'Deactivate user' : 'Activate user'}
        confirmText={confirm?.type === 'delete' ? 'Delete' : confirm?.user?.isActive ? 'Deactivate' : 'Activate'}
        message={confirm?.type === 'delete' ? `Delete ${confirm?.user?.name} permanently? Users who are linked to tickets cannot be deleted; deactivate them instead.` : confirm?.user?.isActive ? `${confirm?.user?.name} will no longer be able to sign in. Their tickets are kept.` : `${confirm?.user?.name} will be able to sign in again.`} />
    </>
  );
}
