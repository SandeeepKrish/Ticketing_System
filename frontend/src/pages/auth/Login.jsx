import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../../assets/logo.png';
import { useAuth } from '../../store/AuthContext';
import { errMsg } from '../../services/api';
import { firstAllowedUserRoute } from '../../utils/constants';
import { Spinner } from '../../components/ui';
import Footer from '../../components/Footer';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ username: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={firstAllowedUserRoute(user) || '/no-access'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!f.username.trim() || !f.password) return setError('Enter your username and password');
    setBusy(true); setError('');
    try {
      const u = await login(f.username.trim(), f.password);
      toast.success(`Welcome, ${u.name}`);
      nav(firstAllowedUserRoute(u) || '/no-access', { replace: true });
    } catch (err) { setError(errMsg(err, 'Unable to sign in')); } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-700 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full border-[40px] border-white/5" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full border-[40px] border-white/5" />
        <div className="relative w-fit rounded-xl bg-white px-5 py-3 shadow-lg"><img src={logo} alt="Unitread" className="h-14 w-auto" /></div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-semibold leading-tight">Raise it once. Track it to done.</h1>
          <p className="mt-4 text-brand-100">One place for every IT, maintenance, finance and plant request. Each ticket goes straight to the right department with a full history.</p>
        </div>
        <p className="relative text-sm text-brand-200">Internal use only</p>
      </div>

      <div className="flex flex-col">
        <div className="flex flex-1 items-center justify-center p-6">
          <form onSubmit={submit} className="w-full max-w-sm" noValidate>
            <img src={logo} alt="Unitread" className="mb-8 h-12 w-auto lg:hidden" />
            <h2 className="text-2xl font-semibold text-slate-900">Sign in</h2>
            <p className="mb-6 mt-1 text-sm text-slate-500">Use the username and password issued by your administrator.</p>
            {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <label className="label" htmlFor="u">Username</label>
            <div className="relative mb-4">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="u" className="input pl-9" autoComplete="username" autoFocus value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
            </div>
            <label className="label" htmlFor="p">Password</label>
            <div className="relative mb-6">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="p" type={show ? 'text' : 'password'} className="input pl-9 pr-10" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
              <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <button className="btn-primary w-full !py-2.5" disabled={busy}>{busy && <Spinner className="!text-white" />}Sign in</button>
          </form>
        </div>
        <Footer className="bg-transparent" />
      </div>
    </div>
  );
}
