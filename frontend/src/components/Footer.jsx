import { version } from '../../package.json';

export default function Footer({ className = '' }) {
  return (
    <footer
      className={`group relative overflow-hidden border-t border-slate-200 bg-white/80 px-4 py-4 text-center transition-all duration-300 hover:border-brand-300 hover:bg-gradient-to-r hover:from-brand-50/70 hover:via-white hover:to-brand-50/70 hover:shadow-[0_-4px_20px_-6px_rgba(41,152,212,0.2)] sm:px-6 ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-center scale-x-0 bg-gradient-to-r from-transparent via-brand-500 to-transparent transition-transform duration-500 ease-out group-hover:scale-x-100"
      />
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-1 transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
        <p className="text-xs font-medium tracking-wide text-slate-600 transition-colors duration-300 group-hover:text-slate-800 sm:text-sm">
          <span className="font-semibold text-slate-800 transition-colors duration-300 group-hover:text-brand-700">
            United Tyrekrafts Pvt. Ltd.
          </span>{' '}
          Copyright &copy; 2026
        </p>
        <p className="text-xs font-bold tracking-wide text-slate-700 transition-all duration-300 group-hover:scale-105 group-hover:text-brand-600 sm:text-sm">
          Developed by IT Department
        </p>
        <span
          title={`Version ${version} (MAJOR.MINOR.PATCH)`}
          className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-slate-600 transition-all duration-300 group-hover:border-brand-300 group-hover:bg-brand-50 group-hover:text-brand-700"
        >
          V {version}
        </span>
      </div>
    </footer>
  );
}
