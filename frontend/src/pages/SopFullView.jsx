import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download, FileText, Printer, X } from 'lucide-react';
import { toast } from 'sonner';
import sopService from '../services/sopService';
import { errMsg } from '../services/api';
import { fmtDateTime, fmtSize } from '../utils/format';
import { Empty, Loading } from '../components/ui';
import SopDocumentViewer, { getSopExt } from '../components/SopDocumentViewer';

export default function SopFullView() {
  const { docId } = useParams();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    sopService
      .getDocument(docId)
      .then((d) => {
        if (!live) return;
        setDoc(d);
        document.title = `${d.title} — UTKPL SOP`;
      })
      .catch((e) => {
        if (live) setError(errMsg(e, 'Unable to load this SOP document.'));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
      document.title = 'Unitread Helpdesk';
    };
  }, [docId]);

  const downloadDoc = async (targetDoc) => {
    const d = targetDoc || doc;
    if (!d) return;
    try {
      const blob = await sopService.fetchDocumentBlob(d._id, 'download');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = d.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(errMsg(e, 'Download failed'));
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-100">
        <Loading />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-100 p-4">
        <div className="card w-full max-w-md p-6">
          <Empty
            title={error || 'SOP document not found'}
            action={
              <button type="button" className="btn-secondary mt-2" onClick={() => window.close()}>
                Close tab
              </button>
            }
          />
        </div>
      </div>
    );
  }

  const ext = getSopExt(doc.originalName);
  const canPrint = ['.docx', '.xlsx', '.txt', '.png', '.jpg', '.jpeg', '.webp'].includes(ext);

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shadow-sm print:hidden sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200">
            <FileText size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{doc.title}</h1>
              {doc.version && (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">
                  {doc.version}
                </span>
              )}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                {ext ? ext.slice(1).toUpperCase() : 'FILE'}
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-500">
              {doc.category?.name ? `${doc.category.name} · ` : ''}
              {doc.originalName} · {fmtSize(doc.size)} · {fmtDateTime(doc.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {canPrint && (
            <button type="button" onClick={() => window.print()} className="btn-secondary !px-3 !py-1.5 !text-xs">
              <Printer size={14} /> <span className="hidden sm:inline">Print</span>
            </button>
          )}
          <button type="button" onClick={() => downloadDoc(doc)} className="btn-primary !px-3 !py-1.5 !text-xs">
            <Download size={14} /> Download
          </button>
          <button
            type="button"
            onClick={() => window.close()}
            title="Close tab"
            aria-label="Close tab"
            className="icon-btn"
          >
            <X size={18} />
          </button>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-auto p-2 sm:p-4">
        <SopDocumentViewer doc={doc} onDownload={downloadDoc} heightClass="h-full min-h-[calc(100vh-5.5rem)]" />
      </main>
    </div>
  );
}
