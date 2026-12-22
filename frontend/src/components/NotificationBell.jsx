import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import api from '../services/api';
import { useUI } from '../store/UIContext';
import { timeAgo } from '../utils/format';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);
  const nav = useNavigate();
  const { refreshKey } = useUI();

  const load = useCallback(() => api.get('/notifications').then((r) => { setItems(r.data.notifications); setUnread(r.data.unreadCount); }).catch(() => {}), []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load, refreshKey]);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.isRead) { await api.patch(`/notifications/${n._id}/read`).catch(() => {}); load(); }
    if (n.ticket) nav(`/tickets/${n.ticket}`);
  };
  const readAll = async () => { await api.patch('/notifications/read-all'); load(); };

  return (
    <div className="relative" ref={ref}>
      <button className="icon-btn relative h-9 w-9" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        <Bell size={19} />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] animate-pop overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <span className="text-sm font-semibold">Notifications</span>
            {unread > 0 && <button className="text-xs font-medium text-brand-600 hover:underline" onClick={readAll}>Mark all read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-500">You are all caught up.</p>}
            {items.map((n) => (
              <button key={n._id} onClick={() => openItem(n)} className={`block w-full border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50 ${n.isRead ? '' : 'bg-brand-50/60'}`}>
                <p className="text-sm font-medium text-slate-800">{n.title}</p>
                {n.message && <p className="line-clamp-2 text-xs text-slate-500">{n.message}</p>}
                <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
