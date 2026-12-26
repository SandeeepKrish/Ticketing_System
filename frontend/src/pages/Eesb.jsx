import { useCallback, useEffect, useState } from 'react';
import { Lightbulb, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import eesbService from '../services/eesbService';
import { errMsg } from '../services/api';
import { useAuth } from '../store/AuthContext';
import { fmtDateTime } from '../utils/format';
import { ConfirmDialog, Empty, Field, Loading, Modal, Spinner } from '../components/ui';

function EesbModal({ open, entry, nextNo, onClose, onSaved }) {
  const edit = Boolean(entry);
  const [f, setF] = useState({ errorProblem: '', errorCode: '', solution: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErr({});
    setF({
      errorProblem: entry?.errorProblem || '',
      errorCode: entry?.errorCode || '',
      solution: entry?.solution || '',
    });
  }, [open, entry]);

  const set = (k) => (e) => {
    setF((prev) => ({ ...prev, [k]: e.target.value }));
    setErr((prev) => ({ ...prev, [k]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.errorProblem.trim()) er.errorProblem = 'Enter the Error / Problem';
    if (!f.solution.trim()) er.solution = 'Enter the step-by-step Solution';
    setErr(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      if (edit) {
        await eesbService.update(entry._id, f);
        toast.success(`EESB #${entry.no} updated`);
      } else {
        const created = await eesbService.create(f);
        toast.success(`EESB #${created.no} added`);
      }
      onSaved();
      onClose();
    } catch (x) {
      toast.error(errMsg(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={edit ? `Update Data — #${entry.no}` : 'Update Data — Add Error & Solution'} size="max-w-2xl">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="No.">
            <input className="input bg-slate-100 font-semibold text-slate-600" value={edit ? entry.no : nextNo} readOnly disabled />
          </Field>
          <div className="sm:col-span-2">
            <Field label="ERROR CODE">
              <input
                className="input font-mono"
                maxLength={100}
                placeholder="e.g. 240 or 8008, 8080 (optional)"
                value={f.errorCode}
                onChange={set('errorCode')}
              />
            </Field>
          </div>
        </div>

        <Field label="Error / Problem" required error={err.errorProblem}>
          <textarea
            className="input min-h-[76px] resize-y"
            maxLength={500}
            placeholder="Describe the error or problem clearly"
            value={f.errorProblem}
            onChange={set('errorProblem')}
            autoFocus
          />
        </Field>

        <Field label="Solution (step by step)" required error={err.solution}>
          <textarea
            className="input min-h-[170px] resize-y leading-relaxed"
            maxLength={5000}
            placeholder={'1. First step...\n2. Second step...\n3. Save and verify'}
            value={f.solution}
            onChange={set('solution')}
          />
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy && <Spinner className="!text-white" />}
            {edit ? 'Save changes' : 'Save entry'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Eesb() {
  const { user } = useAuth();
  const admin = user?.role === 'admin';

  const [entries, setEntries] = useState([]);
  const [nextNo, setNextNo] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  const [modal, setModal] = useState({ open: false, entry: null });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(() => {
    setLoading(true);
    eesbService
      .list(debounced)
      .then((res) => {
        setEntries(res.entries);
        setNextNo(res.nextNo);
      })
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [debounced]);

  useEffect(() => {
    load();
  }, [load]);

  const runDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await eesbService.remove(confirm._id);
      toast.success(`EESB #${confirm.no} deleted`);
      setConfirm(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-panel-swap space-y-5">
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#1f4e78] via-brand-700 to-brand-500 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <Lightbulb size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">EESB</h1>
              <p className="mt-1 text-sm text-sky-100">
                Error &amp; Solution Knowledge Base · United Tyrekrafts Pvt. Ltd.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModal({ open: true, entry: null })}
            className="btn bg-white text-[#1f4e78] shadow-sm hover:bg-sky-50"
          >
            <Plus size={17} /> Update Data
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input bg-white pl-9 pr-9"
            placeholder="Search by No., error code, problem, or solution..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search EESB entries"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <p className="text-xs font-medium text-slate-500">
          {entries.length} error solution{entries.length === 1 ? '' : 's'}
        </p>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Loading />
        ) : entries.length === 0 ? (
          <Empty
            title={debounced ? 'No matching error solutions found' : 'No EESB entries yet'}
            hint={debounced ? 'Try clearing or changing your search keyword.' : 'Click "Update Data" to add the first error and solution.'}
            action={
              !debounced ? (
                <button type="button" className="btn-primary mt-2" onClick={() => setModal({ open: true, entry: null })}>
                  <Plus size={16} /> Update Data
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-[#1f4e78] text-white">
                  <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold">No.</th>
                  <th className="min-w-[220px] px-4 py-3 text-left text-xs font-semibold">Error / Problem</th>
                  <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold">ERROR CODE</th>
                  <th className="min-w-[340px] px-4 py-3 text-left text-xs font-semibold">Solution (step by step)</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((row) => (
                  <tr key={row._id} className="align-top transition-colors hover:bg-brand-50/40">
                    <td className="px-4 py-4">
                      <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-[#1f4e78]/10 px-2 text-xs font-bold tabular-nums text-[#1f4e78]">
                        {row.no}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold leading-snug text-slate-900">{row.errorProblem}</p>
                      {row.updatedBy?.name && (
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          Updated by {row.updatedBy.name} · {fmtDateTime(row.updatedAt)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {row.errorCode ? (
                        <span className="inline-flex whitespace-nowrap rounded-md bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                          {row.errorCode}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="whitespace-pre-line rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 ring-1 ring-inset ring-slate-200/70">
                        {row.solution}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          title="Update / edit entry"
                          aria-label={`Edit entry ${row.no}`}
                          onClick={() => setModal({ open: true, entry: row })}
                          className="icon-btn"
                        >
                          <Pencil size={15} />
                        </button>
                        {admin && (
                          <button
                            type="button"
                            title="Delete entry"
                            aria-label={`Delete entry ${row.no}`}
                            onClick={() => setConfirm(row)}
                            className="icon-btn hover:!bg-red-50 hover:!text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EesbModal
        open={modal.open}
        entry={modal.entry}
        nextNo={nextNo}
        onClose={() => setModal({ open: false, entry: null })}
        onSaved={load}
      />

      {admin && (
        <ConfirmDialog
          open={Boolean(confirm)}
          busy={busy}
          danger
          onClose={() => setConfirm(null)}
          onConfirm={runDelete}
          title="Delete EESB entry"
          confirmText="Delete"
          message={`Permanently delete entry #${confirm?.no} ("${confirm?.errorProblem}")?`}
        />
      )}
    </div>
  );
}
