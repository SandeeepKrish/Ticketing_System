import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BookOpen, Download, ExternalLink, FileText } from 'lucide-react';
import { toast } from 'sonner';
import sopService from '../../services/sopService';
import { errMsg } from '../../services/api';
import { SOP_COLOR_THEMES } from '../../utils/constants';
import { fmtDateTime, fmtSize } from '../../utils/format';
import { Empty, Loading } from '../../components/ui';
import SopDocumentViewer, { getSopExt } from '../../components/SopDocumentViewer';

const NEW_TAB_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt']);

export default function SopViewer() {
  const { categoryId } = useParams();
  const [category, setCategory] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [activeDocId, setActiveDocId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const openDoc = async (doc) => {
    try {
      await sopService.openInNewTab(doc);
    } catch (e) {
      toast.error(errMsg(e, 'Unable to open document'));
    }
  };

  if (!categoryId) {
      setCategory(null);
      setDocuments([]);
      setLoading(false);
      return undefined;
    }
    let live = true;
    setLoading(true);
    setError('');
    sopService
      .listDocuments(categoryId)
      .then((res) => {
        if (!live) return;
        setCategory(res.category);
        setDocuments(res.documents);
        setActiveDocId(res.documents[0]?._id || '');
      })
      .catch((e) => {
        if (live) setError(errMsg(e, 'Unable to load this SOP section.'));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [categoryId]);

  const downloadDoc = async (doc) => {
    try {
      const blob = await sopService.fetchDocumentBlob(doc._id, 'download');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(errMsg(e, 'Download failed'));
    }
  };

  const openDoc = async (doc) => {
    try {
      await sopService.openInNewTab(doc);
    } catch (e) {
      toast.error(errMsg(e, 'Unable to open document'));
    }
  };

  if (!categoryId) {
    return (
      <div className="card animate-panel-swap mx-auto mt-6 max-w-xl p-10 text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <BookOpen size={28} />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">Welcome To UTKPL SOP</h1>
        <p className="mt-2 text-sm text-slate-500">
          Click the <span className="font-semibold text-slate-700">UTKPL SOP</span> dropdown in the left menu to choose an SOP section.
        </p>
      </div>
    );
  }

  if (loading) return <Loading />;
  if (error) return <div className="card"><Empty title={error} /></div>;

  const th = SOP_COLOR_THEMES[category?.color] || SOP_COLOR_THEMES.brand;
  const activeDoc = documents.find((d) => d._id === activeDocId) || documents[0] || null;
  const ext = getSopExt(activeDoc?.originalName);

  return (
    <div key={categoryId} className="animate-panel-swap space-y-5">
      <div className="card relative overflow-hidden p-5">
        <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${th.bar}`} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${th.icon}`}>
              <FileText size={22} />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{category?.name}</h1>
              {category?.description && <p className="mt-0.5 text-sm text-slate-500">{category.description}</p>}
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              documents.length > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {documents.length > 0 ? `${documents.length} document${documents.length === 1 ? '' : 's'}` : 'No SOP available'}
          </span>
        </div>
      </div>

      {documents.length === 0 ? (
        <div className="card">
          <Empty
            title="There is no SOP uploaded by admin."
            hint={`Once the administrator uploads a document for ${category?.name || 'this section'}, it will appear here automatically.`}
          />
        </div>
      ) : (
        <>
          {documents.length > 1 && (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="SOP documents">
              {documents.map((doc) => {
                const isActive = doc._id === activeDoc?._id;
                return (
                  <button
                    key={doc._id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveDocId(doc._id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
                    }`}
                  >
                    <FileText size={13} />
                    <span className="max-w-[180px] truncate">{doc.title}</span>
                    {doc.version && (
                      <span className={`font-mono text-[10px] ${isActive ? 'text-sky-100' : 'text-slate-400'}`}>{doc.version}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {activeDoc && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-semibold text-slate-900">{activeDoc.title}</h2>
                    {activeDoc.version && (
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">
                        {activeDoc.version}
                      </span>
                    )}
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      {ext ? ext.slice(1).toUpperCase() : 'FILE'}
                    </span>
                  </div>
                  {activeDoc.description && <p className="mt-0.5 text-sm text-slate-600">{activeDoc.description}</p>}
                  <p className="mt-1 text-xs text-slate-400">
                    {activeDoc.originalName} · {fmtSize(activeDoc.size)} · Updated {fmtDateTime(activeDoc.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {NEW_TAB_EXT.has(ext) && (
                    <button type="button" className="btn-secondary !px-3 !py-2 !text-xs" onClick={() => openDoc(activeDoc)}>
                      <ExternalLink size={14} /> Open in new tab
                    </button>
                  )}
                  <button type="button" className="btn-primary !px-3.5 !py-2 !text-xs" onClick={() => downloadDoc(activeDoc)}>
                    <Download size={15} /> Download
                  </button>
                </div>
              </div>
              <SopDocumentViewer doc={activeDoc} onDownload={downloadDoc} heightClass="h-[72vh]" />
            </div>
          )}
        </>
      )}
    </div>
  );
}
