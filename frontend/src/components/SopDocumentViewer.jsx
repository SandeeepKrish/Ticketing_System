import { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { toast } from 'sonner';
import sopService from '../services/sopService';
import { errMsg } from '../services/api';
import { Loading } from './ui';

const MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
};

export const getSopExt = (name = '') => {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i).toLowerCase() : '';
};

const fmtCell = (val) => {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  return String(val);
};

export default function SopDocumentViewer({ doc, onDownload, heightClass = 'h-[70vh]' }) {
  const ext = getSopExt(doc?.originalName);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [blobUrl, setBlobUrl] = useState('');
  const [text, setText] = useState('');
  const [docxHtml, setDocxHtml] = useState('');
  const [sheets, setSheets] = useState([]);
  const [activeSheet, setActiveSheet] = useState(0);

  useEffect(() => {
    if (!doc) return undefined;
    let alive = true;
    let createdUrl = '';

    setLoading(true);
    setError('');
    setBlobUrl('');
    setText('');
    setDocxHtml('');
    setSheets([]);
    setActiveSheet(0);

    const unsupported = !['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt', '.docx', '.xlsx'].includes(ext);
    if (unsupported) {
      setLoading(false);
      return undefined;
    }

    (async () => {
      try {
        const rawBlob = await sopService.fetchDocumentBlob(doc._id, 'view');
        if (!alive) return;

        if (ext === '.pdf' || ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp') {
          const typedBlob = new Blob([rawBlob], { type: MIME_BY_EXT[ext] || rawBlob.type });
          createdUrl = URL.createObjectURL(typedBlob);
          setBlobUrl(createdUrl);
        } else if (ext === '.txt') {
          setText(await rawBlob.text());
        } else if (ext === '.docx') {
          const [{ default: mammoth }, { default: DOMPurify }] = await Promise.all([
            import('mammoth'),
            import('dompurify'),
          ]);
          const arrayBuffer = await rawBlob.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer });
          if (!alive) return;
          setDocxHtml(DOMPurify.sanitize(result.value));
        } else if (ext === '.xlsx') {
          const { default: readXlsxFile } = await import('read-excel-file/browser');
          const parsed = await readXlsxFile(rawBlob);
          if (!alive) return;
          setSheets(parsed || []);
        }
      } catch (e) {
        if (alive) {
          const msg = errMsg(e, 'Unable to preview this document in the browser.');
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [doc, ext]);

  if (!doc) return null;
  if (loading) return <div className="card py-16"><Loading /></div>;

  if (error) {
    return (
      <div className="card flex flex-col items-center gap-3 py-12 text-center">
        <FileText size={28} className="text-slate-400" />
        <p className="text-sm text-slate-600">{error}</p>
        <button type="button" className="btn-primary" onClick={() => onDownload(doc)}>
          <Download size={16} /> Download SOP
        </button>
      </div>
    );
  }

  if (ext === '.pdf') {
    return <iframe title={doc.title} src={blobUrl} className={`${heightClass} w-full rounded-xl border border-slate-200 bg-white shadow-sm`} />;
  }

  if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp') {
    return (
      <div className={`card grid ${heightClass} place-items-center overflow-auto bg-slate-50 p-4`}>
        <img src={blobUrl} alt={doc.title} className="max-h-full w-auto rounded-lg shadow-sm" />
      </div>
    );
  }

  if (ext === '.txt') {
    return (
      <pre className={`card smooth-scroll ${heightClass} overflow-auto whitespace-pre-wrap break-words bg-slate-50 p-5 font-mono text-xs leading-relaxed text-slate-800`}>
        {text}
      </pre>
    );
  }

  if (ext === '.docx') {
    return (
      <div className={`card smooth-scroll ${heightClass} overflow-auto bg-white p-6 sm:p-8`}>
        <article
          className="sop-docx-content mx-auto max-w-4xl text-sm leading-relaxed text-slate-800"
          dangerouslySetInnerHTML={{ __html: docxHtml || '<p class="text-slate-500">This document appears to be empty.</p>' }}
        />
      </div>
    );
  }

  if (ext === '.xlsx') {
    const current = sheets[activeSheet];
    const rows = current?.data || [];
    return (
      <div className={`card flex ${heightClass} flex-col overflow-hidden bg-white`}>
        {sheets.length > 1 && (
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50 px-3 py-2">
            {sheets.map((sh, i) => (
              <button
                key={sh.sheet || i}
                type="button"
                onClick={() => setActiveSheet(i)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  i === activeSheet ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-brand-50'
                }`}
              >
                {sh.sheet || `Sheet ${i + 1}`}
              </button>
            ))}
          </div>
        )}
        <div className="smooth-scroll flex-1 overflow-auto">
          {rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">This sheet is empty.</p>
          ) : (
            <table className="min-w-full border-collapse text-xs">
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className={rIdx === 0 ? 'sticky top-0 bg-slate-100 font-semibold text-slate-800' : 'odd:bg-white even:bg-slate-50/50'}>
                    <td className="border border-slate-200 bg-slate-50 px-2 py-1.5 text-center text-[10px] font-medium text-slate-400">
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="max-w-[260px] whitespace-pre-wrap break-words border border-slate-200 px-3 py-1.5 text-slate-700">
                        {fmtCell(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // Legacy .doc / .xls / .ppt / .pptx — browsers cannot render these natively offline
  return (
    <div className="card flex flex-col items-center gap-3 py-14 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
        <FileText size={22} />
      </div>
      <div className="max-w-md">
        <p className="font-medium text-slate-800">{doc.originalName}</p>
        <p className="mt-1 text-sm text-slate-500">
          Direct in-browser preview is supported for PDF, Word (.docx), Excel (.xlsx), Images, and TXT files.
          For <span className="font-semibold uppercase">{ext.slice(1) || 'this'}</span> files, click Download to open it in Microsoft Office.
        </p>
      </div>
      <button type="button" className="btn-primary mt-1" onClick={() => onDownload(doc)}>
        <Download size={16} /> Download SOP
      </button>
    </div>
  );
}
