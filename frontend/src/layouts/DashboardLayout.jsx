import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  Archive, BarChart3, Building2, CheckCircle2, ClipboardCheck, Clock, Inbox, LayoutDashboard, Loader, LogOut, Menu, MessageSquareMore,
  PauseCircle, Phone, Plus, PlusCircle, Search, Settings, Ticket, UserCircle, Users, X,
} from 'lucide-react';
import logo from '../assets/logo.png';
import { useAuth } from '../store/AuthContext';
import { useUI } from '../store/UIContext';
import NotificationBell from '../components/NotificationBell';
import CreateTicketModal from '../components/CreateTicketModal';
import Footer from '../components/Footer';
import { hasMenu } from '../utils/constants';
import { initials } from '../utils/format';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/tickets', label: 'All Tickets', icon: Ticket, end: true },
  { to: '/admin/tickets/open', label: 'Open Tickets', icon: Inbox },
  { to: '/admin/tickets/in-progress', label: 'In Progress', icon: Loader },
  { to: '/admin/tickets/pending', label: 'Pending', icon: Clock },
  { to: '/admin/tickets/awaiting-information', label: 'Awaiting Information', icon: MessageSquareMore },
  { to: '/admin/tickets/on-hold', label: 'On Hold', icon: PauseCircle },
  { to: '/admin/tickets/resolved', label: 'Resolved', icon: CheckCircle2 },
  { to: '/admin/tickets/closed', label: 'Closed', icon: Archive },
  { divider: 'Administration' },
  { to: '/admin/users', label: 'Users Management', icon: Users },
  { to: '/admin/departments', label: 'Department Management', icon: Building2 },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];
const USER_NAV = [
  { key: 'dashboard', to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'my_tickets', to: '/my-tickets', label: 'My Tickets', icon: Ticket },
  { key: 'assigned_tasks', to: '/assigned-tasks', label: 'Assigned Tasks', icon: ClipboardCheck },
  { key: 'department_tickets', to: '/department-tickets', label: 'Department Tickets', icon: Building2, needsDept: true },
  { key: 'create_ticket', action: 'create', label: 'Create Ticket', icon: PlusCircle },
  { key: 'profile', to: '/profile', label: 'Profile', icon: UserCircle },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { openCreate } = useUI();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const admin = user.role === 'admin';
  const items = admin
    ? ADMIN_NAV
    : USER_NAV.filter((it) => hasMenu(user, it.key) && (!it.needsDept || Boolean(user.department)));

  const searchTarget = admin
    ? '/admin/tickets'
    : hasMenu(user, 'my_tickets')
      ? '/my-tickets'
      : hasMenu(user, 'assigned_tasks')
        ? '/assigned-tasks'
        : hasMenu(user, 'department_tickets') && user.department
          ? '/department-tickets'
          : null;

  const doLogout = async () => { await logout(); nav('/login'); };
  const search = (e) => {
    e.preventDefault();
    if (!searchTarget) return;
    nav(`${searchTarget}?search=${encodeURIComponent(q.trim())}`);
  };

  const linkCls = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-500 text-white shadow-sm' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'}`;

  return (
    <div className="min-h-screen">
      {menu && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setMenu(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
          <Link to="/" onClick={() => setMenu(false)}><img src={logo} alt="Unitread" className="h-9 w-auto" /></Link>
          <button className="icon-btn lg:hidden" onClick={() => setMenu(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main">
          {items.map((it, i) =>
            it.divider ? (
              <p key={i} className="px-3 pb-1 pt-4 text-xs font-semibold text-slate-400">{it.divider}</p>
            ) : it.action ? (
              <button key={i} onClick={() => { setMenu(false); openCreate(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-brand-50 hover:text-brand-700">
                <it.icon size={18} />{it.label}
              </button>
            ) : (
              <NavLink key={it.to} to={it.to} end={it.end ?? false} className={linkCls} onClick={() => setMenu(false)}><it.icon size={18} />{it.label}</NavLink>
            )
          )}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <button onClick={doLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"><LogOut size={18} />Logout</button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="icon-btn lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={20} /></button>
          {searchTarget && (
            <form onSubmit={search} className="relative hidden max-w-sm flex-1 sm:block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input bg-slate-50 pl-9" placeholder="Find a ticket by ID or subject" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Quick ticket search" />
            </form>
          )}
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {admin && (
              <button className="btn-primary !px-3 sm:!px-4" onClick={openCreate}><Plus size={16} /><span className="hidden sm:inline">Create ticket</span></button>
            )}
            <Link to="/contact" className="icon-btn h-9 w-auto gap-1.5 px-2 text-sm font-medium" title="Contact us"><Phone size={17} /><span className="hidden md:inline">Contact us</span></Link>
            <NotificationBell />
            <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">{initials(user.name)}</div>
              <div className="hidden leading-tight md:block">
                <p className="text-sm font-semibold text-slate-800">{user.name}</p>
                <p className="text-xs capitalize text-slate-500">{admin ? 'Administrator' : user.department?.name || 'Employee'}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6"><Outlet /></main>
        <Footer />
      </div>
      <CreateTicketModal />
    </div>
  );
}
