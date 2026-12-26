import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Archive, BarChart3, BookOpen, Building2, CheckCircle2, ChevronDown, ClipboardCheck, Inbox, LayoutDashboard, Lightbulb, Loader, LogOut, Menu, MessageSquareMore,
  PauseCircle, Phone, Plus, PlusCircle, Search, Settings, Ticket, UserCircle, Users, X,
} from 'lucide-react';
import logo from '../assets/logo.png';
import { useAuth } from '../store/AuthContext';
import { useUI } from '../store/UIContext';
import sopService from '../services/sopService';
import NotificationBell from '../components/NotificationBell';
import CreateTicketModal from '../components/CreateTicketModal';
import Footer from '../components/Footer';
import UTKPLBot from '../components/UTKPLBot';
import { hasMenu } from '../utils/constants';
import { initials } from '../utils/format';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/tickets', label: 'All Tickets', icon: Ticket, end: true },
  { to: '/admin/tickets/open', label: 'Open Tickets', icon: Inbox },
  { to: '/admin/tickets/in-progress', label: 'In Progress', icon: Loader },
  { to: '/admin/tickets/awaiting-information', label: 'Awaiting Information', icon: MessageSquareMore },
  { to: '/admin/tickets/on-hold', label: 'On Hold', icon: PauseCircle },
  { to: '/admin/tickets/resolved', label: 'Resolved', icon: CheckCircle2 },
  { to: '/admin/tickets/closed', label: 'Closed', icon: Archive },
  { divider: 'Administration' },
  { to: '/sop', label: 'UTKPL SOP', icon: BookOpen },
  { to: '/eesb', label: 'EESB', icon: Lightbulb },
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
  { key: 'utkpl_sop', to: '/sop', label: 'UTKPL SOP', icon: BookOpen },
  { key: 'eesb', to: '/eesb', label: 'EESB', icon: Lightbulb },
  { key: 'profile', to: '/profile', label: 'Profile', icon: UserCircle },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { openCreate, refreshKey } = useUI();
  const nav = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const [sopOpen, setSopOpen] = useState(() => location.pathname.startsWith('/sop'));
  const [sopCategories, setSopCategories] = useState([]);
  const [sopLoading, setSopLoading] = useState(false);
  const admin = user.role === 'admin';
  const showUserSop = !admin && hasMenu(user, 'utkpl_sop');

  useEffect(() => {
    if (!showUserSop) return undefined;
    let live = true;
    setSopLoading(true);
    sopService
      .listCategories()
      .then((list) => {
        if (live) setSopCategories(list);
      })
      .catch(() => {})
      .finally(() => {
        if (live) setSopLoading(false);
      });
    return () => {
      live = false;
    };
  }, [showUserSop, refreshKey]);

  useEffect(() => {
    if (showUserSop && location.pathname.startsWith('/sop')) setSopOpen(true);
  }, [showUserSop, location.pathname]);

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
            ) : it.key === 'utkpl_sop' && !admin ? (
              <div key={it.key}>
                <button
                  type="button"
                  onClick={() => setSopOpen((o) => !o)}
                  aria-expanded={sopOpen}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    location.pathname.startsWith('/sop')
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <it.icon size={18} />
                    {it.label}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 transition-transform duration-200 ${sopOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {sopOpen && (
                  <div className="ml-4 mt-1 space-y-0.5 border-l border-slate-200 pl-2.5">
                    {sopLoading && sopCategories.length === 0 ? (
                      <p className="px-2 py-1.5 text-xs text-slate-400">Loading SOPs...</p>
                    ) : sopCategories.length === 0 ? (
                      <p className="px-2 py-1.5 text-xs text-slate-400">No SOP available</p>
                    ) : (
                      sopCategories.map((cat) => (
                        <NavLink
                          key={cat._id}
                          to={`/sop/${cat._id}`}
                          onClick={() => setMenu(false)}
                          className={({ isActive }) =>
                            `flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                              isActive
                                ? 'bg-brand-500 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'
                            }`
                          }
                        >
                          <span className="truncate">{cat.name}</span>
                          {cat.docCount > 0 && (
                            <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] leading-none">
                              {cat.docCount}
                            </span>
                          )}
                        </NavLink>
                      ))
                    )}
                  </div>
                )}
              </div>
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
      <UTKPLBot />
    </div>
  );
}
