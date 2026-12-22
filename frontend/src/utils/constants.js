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
  { key: 'Pending', countKey: 'Pending', label: 'Pending', title: 'Includes Awaiting Information and On Hold' },
  { key: 'Resolved', countKey: 'Resolved', label: 'Resolved' },
  { key: 'Closed', countKey: 'Closed', label: 'Closed' },
];

export const STATUS_SELECT_GROUPS = [
  { label: 'Active', options: ['Open', 'Work In Progress'] },
  { label: 'Pending', options: ['Awaiting Information', 'On Hold'] },
  { label: 'Completed', options: ['Resolved', 'Closed'] },
];

export const USER_MENU_OPTIONS = [
  { key: 'dashboard', label: 'Dashboard', description: 'Summary cards and recent tickets', path: '/dashboard' },
  { key: 'my_tickets', label: 'My Tickets', description: 'Tickets created by the user', path: '/my-tickets' },
  { key: 'assigned_tasks', label: 'Assigned Tasks', description: 'Tickets assigned to or claimed by the user', path: '/assigned-tasks' },
  { key: 'department_tickets', label: 'Department Tickets', description: 'Shared queue for the linked department', path: '/department-tickets' },
  { key: 'create_ticket', label: 'Create Ticket', description: 'Raise new support tickets' },
  { key: 'profile', label: 'Profile', description: 'View account details and change password', path: '/profile' },
];

export const ALL_USER_MENU_KEYS = USER_MENU_OPTIONS.map((m) => m.key);

export const hasMenu = (user, key) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!Array.isArray(user.allowedMenus)) return true; // legacy users default to full access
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
