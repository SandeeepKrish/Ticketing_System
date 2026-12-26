import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Download,
  Eye,
  FileText,
  FolderPlus,
  Pencil,
  Search,
  Trash2,
  Upload,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { errMsg } from '../services/api';
import sopService from '../services/sopService';
import { useAuth } from '../store/AuthContext';
import { useUI } from '../store/UIContext';
import { SOP_COLOR_THEMES } from '../utils/constants';
import { fmtDateTime, fmtSize } from '../utils/format';
import { ConfirmDialog, Empty, Field, Loading, Modal, PageHeader, Spinner } from '../components/ui';
import SopDocumentViewer, { getSopExt } from '../components/SopDocumentViewer';

const COLOR_KEYS = Object.keys(SOP_COLOR_THEMES);
const MAX_SOP_SIZE = 10 * 1024 * 1024;
const NEW_TAB_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt']);

function CategoryFormModal({ open, category, onClose, onSaved }) {
  const edit = Boolean(category);
  const [f, setF] = useState({ name: '', description: '', color: 'brand' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErr('');
    setF({
      name: category?.name || '',
      description: category?.description || '',
      color: category?.color || 'brand',
    });
  }, [open, category]);

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr('Enter an SOP box name');
    setBusy(true);
    try {
      if (edit) await api.put(`/sop/categories/${category._id}`, f);
      else await api.post('/sop/categories', f);
      toast.success(edit ? 'SOP box updated' : 'SOP box added');
      onSaved();
      onClose();
    } catch (x) {
      toast.error(errMsg(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={edit ? `Edit ${category.name}` : 'Add SOP Box'} size="max-w-md">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Box name" required error={err}>
          <input
            className="input"
            maxLength={80}
            placeholder="e.g. Quality SOP, Dispatch SOP"
            value={f.name}
            onChange={(e) => {
              setF({ ...f, name: e.target.value });
              setErr('');
            }}
            autoFocus
          />
        </Field>
        <Field label="Description">
          <textarea
            className="input"
            rows={3}
            maxLength={300}
            placeholder="Short summary of what SOPs belong in this box"
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
        </Field>
        <div>
          <p className="label">Accent color</p>
          <div className="flex flex-wrap gap-2">
            {COLOR_KEYS.map((key) => {
              const th = SOP_COLOR_THEMES[key];
              const selected = f.color === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setF({ ...f, color: key })}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    selected ? 'border-slate-800 bg-slate-50 text-slate-900 ring-1 ring-slate-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${th.dot}`} />
                  {th.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>
            {busy && <Spinner className="!text-white" />}
            {edit ? 'Save changes' : 'Add box'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function UploadSopModal({ open, category, onClose, onUploaded }) {
  const [f, setF] = useState({ title: '', version: 'v1.0', description: '' });
  const [file, setFile] = useState(null);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setF({ title: '', version: 'v1.0', description: '' });
    setFile(null);
    setErr({});
  }, [open]);

  const pickFile = (picked) => {
    if (!picked) return;
    if (picked.size > MAX_SOP_SIZE) {
      toast.error('File is larger than 10 MB');
      return;
    }
    setFile(picked);
    setErr((prev) => ({ ...prev, file: '' }));
    setF((prev) => ({
      ...prev,
      title: prev.title || picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.title.trim()) er.title = 'Enter an SOP title';
    if (!file) er.file = 'Select an SOP file to upload';
    setErr(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', f.title.trim());
      fd.append('version', f.version.trim());
      fd.append('description', f.description.trim());
      fd.append('file', file);
      await api.post(`/sop/categories/${category._id}/documents`, fd);
      toast.success(`SOP uploaded to ${category.name}`);
      onUploaded();
      onClose();
    } catch (x) {
      toast.error(errMsg(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Upload SOP — ${category?.name || ''}`} size="max-w-lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field label="SOP Title" required error={err.title}>
              <input
                className="input"
                maxLength={160}
                placeholder="e.g. Gate Entry Procedure"
                value={f.title}
                onChange={(e) => {
                  setF({ ...f, title: e.target.value });
                  setErr({ ...err, title: '' });
                }}
              />
            </Field>
          </div>
          <Field label="Version">
            <input
              className="input"
              maxLength={20}
              placeholder="v1.0"
              value={f.version}
              onChange={(e) => setF({ ...f, version: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Notes (optional)">
          <textarea
            className="input"
            rows={2}
            maxLength={500}
            placeholder="Brief note about what this SOP covers"
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
        </Field>
        <div>
          <label className="label">
            SOP File <span className="text-red-500">*</span>
          </label>
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files?.[0]); }}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center transition ${
              drag ? 'border-brand-500 bg-brand-50' : 'border-brand-200 bg-brand-50/40 hover:bg-brand-50'
            }`}
          >
            <UploadCloud className="text-brand-500" />
            <span className="text-sm font-semibold text-brand-600">{file ? file.name : 'Click to choose or drag and drop'}</span>
            <span className="text-xs text-slate-500">
              {file ? fmtSize(file.size) : 'PDF, Word, Excel, PowerPoint, Images, or TXT (max 10 MB)'}
            </span>
          </div>
          <input
            ref={inputRef}
            type="file"
            hidden
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          {err.file && <p className="err">{err.file}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>
            {busy ? <Spinner className="!text-white" /> : <Upload size={16} />}
            Upload SOP
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PreviewModal({ doc, onClose, onDownload }) {
  return (
    <Modal open={Boolean(doc)} onClose={onClose} title={doc?.title || 'Preview SOP'} size="max-w-5xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="truncate">{doc?.originalName}{doc?.version ? ` · ${doc.version}` : ''}</span>
        <button type="button" className="btn-secondary !px-3 !py-1.5 !text-xs" onClick={() => onDownload(doc)}>
          <Download size={14} /> Download
        </button>
      </div>
      <SopDocumentViewer doc={doc} onDownload={onDownload} heightClass="h-[68vh]" />
    </Modal>
  );
}

export default function UtkplSop() {
  const { user } = useAuth();
  const { bump } = useUI();
  const admin = user?.role === 'admin';

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);

  const [catModal, setCatModal] = useState({ open: false, category: null });
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [confirm, setConfirm] = useState(null); // { type: 'category'|'document', item }
  const [busy, setBusy] = useState(false);

  const loadCategories = useCallback(() => {
    setLoading(true);
    sopService
      .listCategories()
      .then((list) => setCategories(list))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, []);

  const loadDocuments = useCallback((catId) => {
    if (!catId) return;
    setDocsLoading(true);
    sopService
      .listDocuments(catId)
      .then((r) => {
        setSelected(r.category);
        setDocuments(r.documents || []);
      })
      .catch((e) => {
        toast.error(errMsg(e));
        setSelected(null);
      })
      .finally(() => setDocsLoading(false));
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q));
  }, [categories, search]);

  const downloadDoc = async (doc) => {
    try {
      const r = await api.get(`/sop/documents/${doc._id}/file`, { params: { mode: 'download' }, responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(errMsg(e, 'Download failed'));
    }
  };

  const viewDoc = async (doc) => {
    try {
      await sopService.openInNewTab(doc);
    } catch (e) {
      toast.error(errMsg(e, 'Unable to open document'));
    }
  };

  const runDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.type === 'category') {
        await sopService.deleteCategory(confirm.item._id);
        toast.success('SOP box deleted');
        if (selected?._id === confirm.item._id) setSelected(null);
        loadCategories();
        bump();
      } else {
        await sopService.deleteDocument(confirm.item._id);
        toast.success('SOP document deleted');
        loadDocuments(selected._id);
        loadCategories();
        bump();
      }
      setConfirm(null);
    } catch (e) {
      toast.error(errMsg(e));
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  const themeOf = (color) => SOP_COLOR_THEMES[color] || SOP_COLOR_THEMES.brand;

  // Inside a selected SOP Box
  if (selected) {
    const th = themeOf(selected.color);
    return (
      <div className="animate-panel-swap">
        <button
          type="button"
          onClick={() => {
            setSelected(null);
            setDocuments([]);
            loadCategories();
          }}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand-600"
        >
          <ArrowLeft size={16} /> Back to all SOPs
        </button>

        <PageHeader title={selected.name} subtitle={selected.description || 'Standard Operating Procedures'}>
          {admin && documents.length > 0 && (
            <button className="btn-primary" onClick={() => setUploadOpen(true)}>
              <Upload size={16} /> Upload SOP
            </button>
          )}
        </PageHeader>

        <div className={`card relative overflow-hidden`}>
          <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${th.bar}`} />
          {docsLoading ? (
            <Loading />
          ) : documents.length === 0 ? (
            <Empty
              title="No SOP uploaded yet"
              hint={admin ? `Upload the first SOP document for ${selected.name}.` : 'The administrator has not uploaded any SOP files in this section yet.'}
              action={
                admin ? (
                  <button className="btn-primary mt-2" onClick={() => setUploadOpen(true)}>
                    <Upload size={16} /> Upload first SOP
                  </button>
                ) : null
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {documents.map((doc) => {
                const ext = getSopExt(doc.originalName);
                const extLabel = ext ? ext.slice(1).toUpperCase() : 'FILE';
                return (
                  <li key={doc._id} className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-slate-50/70">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${th.icon}`}>
                        <FileText size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-semibold text-slate-900">{doc.title}</h3>
                          {doc.version && (
                            <span className="rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">
                              {doc.version}
                            </span>
                          )}
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{extLabel}</span>
                        </div>
                        {doc.description && <p className="mt-0.5 text-sm text-slate-600">{doc.description}</p>}
                        <p className="mt-1 text-xs text-slate-400">
                          {doc.originalName} · {fmtSize(doc.size)} · Uploaded by {doc.uploadedBy?.name || 'Administrator'} on {fmtDateTime(doc.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {NEW_TAB_EXT.has(ext) && (
                        <button type="button" className="btn-secondary !px-3 !py-1.5 !text-xs" onClick={() => viewDoc(doc)}>
                          <Eye size={14} /> View
                        </button>
                      )}
                      <button type="button" className="btn-primary !px-3 !py-1.5 !text-xs" onClick={() => downloadDoc(doc)}>
                        <Download size={14} /> Download
                      </button>
                      {admin && (
                        <button
                          type="button"
                          title="Delete SOP"
                          aria-label={`Delete ${doc.title}`}
                          onClick={() => setConfirm({ type: 'document', item: doc })}
                          className="icon-btn hover:!bg-red-50 hover:!text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <UploadSopModal
          open={uploadOpen}
          category={selected}
          onClose={() => setUploadOpen(false)}
          onUploaded={() => {
            loadDocuments(selected._id);
            loadCategories();
            bump();
          }}
        />
        <PreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} onDownload={downloadDoc} />
        <ConfirmDialog
          open={confirm?.type === 'document'}
          busy={busy}
          danger
          onClose={() => setConfirm(null)}
          onConfirm={runDelete}
          title="Delete SOP document"
          confirmText="Delete"
          message={`Permanently delete "${confirm?.item?.title}"? Employees will no longer be able to view or download it.`}
        />
      </div>
    );
  }

  // Main UTKPL SOP grid view
  return (
    <div className="animate-panel-swap">
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-sky-500 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <BookOpen size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome To UTKPL SOP</h1>
              <p className="mt-1 text-sm text-sky-100">
                United Tyrekrafts Pvt. Ltd. · Intranet Standard Operating Procedures
              </p>
            </div>
          </div>
          {admin && (
            <button
              type="button"
              onClick={() => setCatModal({ open: true, category: null })}
              className="btn bg-white text-brand-700 shadow-sm hover:bg-sky-50"
            >
              <FolderPlus size={17} /> Add SOP Box
            </button>
          )}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input bg-white pl-9"
            placeholder="Search SOP boxes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search SOP boxes"
          />
        </div>
        <p className="text-xs font-medium text-slate-500">
          {filteredCategories.length} SOP section{filteredCategories.length === 1 ? '' : 's'}
        </p>
      </div>

      {loading ? (
        <Loading />
      ) : filteredCategories.length === 0 ? (
        <div className="card">
          <Empty
            title="No SOP boxes found"
            hint={search ? 'Try clearing your search.' : admin ? 'Click "Add SOP Box" to create your first section.' : 'No SOP sections are available yet.'}
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredCategories.map((cat) => {
            const th = themeOf(cat.color);
            return (
              <div
                key={cat._id}
                role="button"
                tabIndex={0}
                onClick={() => loadDocuments(cat._id)}
                onKeyDown={(e) => e.key === 'Enter' && loadDocuments(cat._id)}
                className={`card group relative flex h-full cursor-pointer flex-col overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${th.hover} ${cat.isActive ? '' : 'opacity-65'}`}
              >
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${th.bar} opacity-80 transition-opacity group-hover:opacity-100`} />
                <div className="flex items-start justify-between gap-2">
                  <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105 ${th.icon}`}>
                    <FileText size={22} />
                  </div>
                  {admin && (
                    <div
                      className="flex items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title="Edit box"
                        aria-label={`Edit ${cat.name}`}
                        onClick={() => setCatModal({ open: true, category: cat })}
                        className="icon-btn"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        title="Delete box"
                        aria-label={`Delete ${cat.name}`}
                        onClick={() => setConfirm({ type: 'category', item: cat })}
                        className="icon-btn hover:!bg-red-50 hover:!text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-brand-700">{cat.name}</h2>
                <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-slate-500">
                  {cat.description || 'Click to view uploaded SOP documents.'}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      cat.docCount > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {cat.docCount > 0 ? `${cat.docCount} SOP${cat.docCount === 1 ? '' : 's'}` : 'No SOP yet'}
                  </span>
                  <span className="text-xs font-medium text-brand-600 group-hover:underline">Open →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {admin && (
        <>
          <CategoryFormModal
            open={catModal.open}
            category={catModal.category}
            onClose={() => setCatModal({ open: false, category: null })}
            onSaved={() => {
              loadCategories();
              bump();
            }}
          />
          <ConfirmDialog
            open={confirm?.type === 'category'}
            busy={busy}
            danger
            onClose={() => setConfirm(null)}
            onConfirm={runDelete}
            title="Delete SOP box"
            confirmText="Delete"
            message={`Delete "${confirm?.item?.name}"? Boxes that still contain uploaded SOP files must be emptied first.`}
          />
        </>
      )}
    </div>
  );
}
