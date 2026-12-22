import { useEffect, useState } from 'react';
import { Clock, Mail, MapPin, Phone, Plus } from 'lucide-react';
import logo from '../assets/logo.png';
import api from '../services/api';
import { useUI } from '../store/UIContext';
import { COMPANY } from '../utils/company';

export default function ContactUs() {
  const { openCreate } = useUI();
  const [departments, setDepartments] = useState([]);
  useEffect(() => { api.get('/departments', { params: { active: true } }).then((r) => setDepartments(r.data.departments)).catch(() => {}); }, []);

  const chips = [
    { icon: Mail, text: COMPANY.supportEmail, href: `mailto:${COMPANY.supportEmail}` },
    { icon: Phone, text: COMPANY.phone, href: `tel:${COMPANY.phone.replace(/\s/g, '')}` },
    ...(COMPANY.mapUrl ? [{ icon: MapPin, text: 'Directions on map', href: COMPANY.mapUrl }] : []),
  ];
  const cards = [
    { icon: Phone, title: 'Call support', text: COMPANY.hours },
    { icon: Mail, title: 'Send an email', text: 'We reply within one working day' },
    { icon: MapPin, title: 'Office address', text: COMPANY.address },
    { icon: Clock, title: 'Urgent plant issue', text: 'Raise a ticket with Critical priority' },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="card overflow-hidden">
        <div className="flex flex-col items-center gap-4 border-b border-slate-100 bg-brand-50/60 px-6 py-10 text-center">
          <img src={logo} alt="Unitread" className="h-16 w-auto" />
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Get in touch with {COMPANY.name}</h1>
          <p className="max-w-2xl text-sm text-slate-600">Need help with something that is not a ticket, or not sure which department to pick? Reach the support team below. For anything that needs tracking, raise a ticket so it reaches the right people with a full history.</p>
          <div className="flex flex-wrap justify-center gap-3">
            {chips.map((c) => <a key={c.text} href={c.href} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:text-brand-600 hover:ring-brand-300"><c.icon size={16} className="text-brand-500" />{c.text}</a>)}
          </div>
          <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Create ticket</button>
        </div>
        <div className="grid gap-5 p-6 sm:grid-cols-2">
          {cards.map((c) => (
            <div key={c.title} className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600"><c.icon size={20} /></div>
              <div><h3 className="font-semibold text-slate-900">{c.title}</h3><p className="text-sm text-slate-500">{c.text}</p></div>
            </div>
          ))}
        </div>
      </div>

      <section className="mt-5">
        <h2 className="mb-3 font-semibold text-slate-900">Departments</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {departments.map((d) => (
            <div key={d._id} className="card p-4">
              <p className="font-semibold text-slate-800">{d.name}</p>
              <p className="mt-1 text-xs text-slate-500">{d.description || `Raise a ticket and select ${d.name} to reach this team.`}</p>
            </div>
          ))}
        </div>
      </section>
      <p className="mt-8 text-center text-xs text-slate-400">{COMPANY.name}, {COMPANY.tagline}</p>
    </div>
  );
}
