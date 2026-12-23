import { useState } from 'react';
import { toast } from 'sonner';
import api, { errMsg } from '../services/api';
import { Field, Spinner } from './ui';

export default function ChangePasswordForm() {
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.currentPassword) er.currentPassword = 'Enter your current password';
    if (f.newPassword.length < 8) er.newPassword = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(f.newPassword) || !/\d/.test(f.newPassword)) er.newPassword = 'Include at least one letter and one number';
    if (f.confirm !== f.newPassword) er.confirm = 'Passwords do not match';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const { data } = await api.post('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword });
      if (data?.token) localStorage.setItem('token', data.token);
      toast.success('Password changed');
      setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Current password" error={err.currentPassword}><input type="password" className="input" autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} /></Field>
      <Field label="New password" error={err.newPassword}><input type="password" className="input" autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} /></Field>
      <Field label="Confirm new password" error={err.confirm}><input type="password" className="input" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></Field>
      <button className="btn-primary" disabled={busy}>{busy && <Spinner className="!text-white" />}Update password</button>
    </form>
  );
}
