import { PageHeader } from '../../components/ui';
import ChangePasswordForm from '../../components/ChangePasswordForm';
import { useAuth } from '../../store/AuthContext';
import { COMPANY } from '../../utils/company';

export default function Settings() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title="Settings" subtitle="Administrator account and application details" />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-1 font-semibold">Change administrator password</h2>
          <p className="mb-4 text-sm text-slate-500">Choose a new password you do not use elsewhere. Your current session stays signed in.</p>
          <ChangePasswordForm />
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Account</h2>
          <dl className="grid grid-cols-3 gap-y-3 text-sm">
            <dt className="text-slate-500">Name</dt><dd className="col-span-2 font-medium">{user.name}</dd>
            <dt className="text-slate-500">Username</dt><dd className="col-span-2 font-medium">{user.username}</dd>
            <dt className="text-slate-500">Role</dt><dd className="col-span-2 font-medium">Administrator</dd>
            <dt className="text-slate-500">Organisation</dt><dd className="col-span-2 font-medium">{COMPANY.name}</dd>
          </dl>
          <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Departments are managed under Department Management and employee accounts under Users Management. Contact details shown on the Contact Us page are set in <code>frontend/src/utils/company.js</code>.</p>
        </section>
      </div>
    </>
  );
}
