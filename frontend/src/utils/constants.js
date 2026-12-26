export const STATUSES = ['Open', 'Work In Progress', 'Awaiting Information', 'On Hold', 'Resolved', 'Closed'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const STATUS_STYLES = {
  Open: 'bg-sky-50 text-sky-700 ring-sky-200',
  'Work In Progress': 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'Awaiting Information': 'bg-amber-50 text-amber-700 ring-amber-200',
  'On Hold': 'bg-slate-100 text-slate-600 ring-slate-300',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Closed: 'bg-zinc-100 text-zinc-600 ring-zinc-300',
};
export const STATUS_DOT = {
  Open: 'bg-sky-500', 'Work In Progress': 'bg-indigo-500', 'Awaiting Information': 'bg-amber-500',
  'On Hold': 'bg-slate-400', Resolved: 'bg-emerald-500', Closed: 'bg-zinc-400',
};
export const STATUS_COLORS = {
  Open: '#0ea5e9', 'Work In Progress': '#6366f1', 'Awaiting Information': '#f59e0b',
  'On Hold': '#94a3b8', Resolved: '#10b981', Closed: '#71717a',
};
export const PRIORITY_STYLES = {
  Low: 'bg-slate-50 text-slate-600 ring-slate-200',
  Medium: 'bg-blue-50 text-blue-700 ring-blue-200',
  High: 'bg-orange-50 text-orange-700 ring-orange-200',
  Critical: 'bg-red-50 text-red-700 ring-red-200',
};
export const PRIORITY_COLORS = { Low: '#94a3b8', Medium: '#3b82f6', High: '#f97316', Critical: '#dc2626' };

export const SLUG_TO_STATUS = {
  open: 'Open',
  'in-progress': 'Work In Progress',
  pending: 'Pending',
  'awaiting-information': 'Awaiting Information',
  'on-hold': 'On Hold',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const STATUS_TABS = [
  { key: '', countKey: 'all', label: 'All' },
  { key: 'Open', countKey: 'Open', label: 'Open' },
  { key: 'Work In Progress', countKey: 'Work In Progress', label: 'Work In Progress' },
  { key: 'Awaiting Information', countKey: 'Awaiting Information', label: 'Awaiting Information' },
  { key: 'On Hold', countKey: 'On Hold', label: 'On Hold' },
  { key: 'Resolved', countKey: 'Resolved', label: 'Resolved' },
  { key: 'Closed', countKey: 'Closed', label: 'Closed' },
];

export const USER_MENU_OPTIONS = [
  { key: 'dashboard', label: 'Dashboard', description: 'Summary cards and recent tickets', path: '/dashboard' },
  { key: 'my_tickets', label: 'My Tickets', description: 'Tickets created by the user', path: '/my-tickets' },
  { key: 'assigned_tasks', label: 'Assigned Tasks', description: 'Tickets assigned to or claimed by the user', path: '/assigned-tasks' },
  { key: 'department_tickets', label: 'Department Tickets', description: 'Shared queue for the linked department', path: '/department-tickets' },
  { key: 'create_ticket', label: 'Create Ticket', description: 'Raise new support tickets' },
  { key: 'profile', label: 'Profile', description: 'View account details and change password', path: '/profile' },
  { key: 'utkpl_sop', label: 'UTKPL SOP', description: 'View and download company SOP documents', path: '/sop' },
  { key: 'eesb', label: 'EESB', description: 'View and update error & solution knowledge base', path: '/eesb' },
];

export const ALL_USER_MENU_KEYS = USER_MENU_OPTIONS.map((m) => m.key);
export const DEFAULT_USER_MENU_KEYS = ALL_USER_MENU_KEYS.filter((k) => k !== 'utkpl_sop' && k !== 'eesb');

export const SOP_COLOR_THEMES = {
  brand: { icon: 'bg-brand-50 text-brand-600 ring-brand-200', bar: 'bg-brand-500', hover: 'hover:border-brand-300', dot: 'bg-brand-500', label: 'Blue' },
  sky: { icon: 'bg-sky-50 text-sky-600 ring-sky-200', bar: 'bg-sky-500', hover: 'hover:border-sky-300', dot: 'bg-sky-500', label: 'Sky' },
  indigo: { icon: 'bg-indigo-50 text-indigo-600 ring-indigo-200', bar: 'bg-indigo-500', hover: 'hover:border-indigo-300', dot: 'bg-indigo-500', label: 'Indigo' },
  emerald: { icon: 'bg-emerald-50 text-emerald-600 ring-emerald-200', bar: 'bg-emerald-500', hover: 'hover:border-emerald-300', dot: 'bg-emerald-500', label: 'Green' },
  amber: { icon: 'bg-amber-50 text-amber-600 ring-amber-200', bar: 'bg-amber-500', hover: 'hover:border-amber-300', dot: 'bg-amber-500', label: 'Amber' },
  rose: { icon: 'bg-rose-50 text-rose-600 ring-rose-200', bar: 'bg-rose-500', hover: 'hover:border-rose-300', dot: 'bg-rose-500', label: 'Rose' },
  purple: { icon: 'bg-purple-50 text-purple-600 ring-purple-200', bar: 'bg-purple-500', hover: 'hover:border-purple-300', dot: 'bg-purple-500', label: 'Purple' },
  slate: { icon: 'bg-slate-100 text-slate-600 ring-slate-200', bar: 'bg-slate-500', hover: 'hover:border-slate-300', dot: 'bg-slate-500', label: 'Slate' },
};

export const hasMenu = (user, key) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!Array.isArray(user.allowedMenus)) return !['utkpl_sop', 'eesb'].includes(key); // opt-in for UTKPL SOP & EESB
  return user.allowedMenus.includes(key);
};

export const firstAllowedUserRoute = (user) => {
  if (!user) return '/login';
  if (user.role === 'admin') return '/admin';
  for (const m of USER_MENU_OPTIONS) {
    if (!m.path) continue;
    if (m.key === 'department_tickets' && !user.department) continue;
    if (hasMenu(user, m.key)) return m.path;
  }
  return null;
};
