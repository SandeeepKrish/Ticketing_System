import { Building2, Mail, Phone, User } from 'lucide-react';
import { PageHeader } from '../../components/ui';
import ChangePasswordForm from '../../components/ChangePasswordForm';
import { useAuth } from '../../store/AuthContext';
import { fmtDate, initials } from '../../utils/format';

export default function Profile() {
  const { user } = useAuth();
  const rows = [[User, 'Username', user.username], [Building2, 'Department', user.department?.name || '-'], [Mail, 'Email', user.email || '-'], [Phone, 'Phone', user.phone || '-']];
  return (
    <>
      <PageHeader title="Profile" subtitle="Your account details" />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-5 flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-xl font-semibold text-brand-700">{initials(user.name)}</div>
            <div><h2 className="text-lg font-semibold">{user.name}</h2><p className="text-sm text-slate-500">{user.designation || 'Employee'}</p></div>
          </div>
          <ul className="space-y-3 text-sm">
            {rows.map(([Icon, l, v]) => <li key={l} className="flex items-center gap-3"><Icon size={16} className="text-slate-400" /><span className="w-24 text-slate-500">{l}</span><span className="font-medium">{v}</span></li>)}
          </ul>
          <p className="mt-5 text-xs text-slate-400">Member since {fmtDate(user.createdAt)}. To change your name or department, ask your administrator.</p>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Change password</h2>
          <ChangePasswordForm />
        </section>
      </div>
    </>
  );
}
