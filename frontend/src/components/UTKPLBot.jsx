import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Send, X } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { useAuth } from '../store/AuthContext';

export function BotMascot({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Antenna */}
      <line x1="32" y1="15" x2="32" y2="7" stroke="#e0f2fe" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="32" cy="6" r="4" fill="#fde047" />
      {/* Cute Ears */}
      <rect x="6" y="27" width="7" height="16" rx="3.5" fill="#bae6fd" />
      <rect x="51" y="27" width="7" height="16" rx="3.5" fill="#bae6fd" />
      {/* Rounded Head */}
      <rect x="11" y="15" width="42" height="36" rx="16" fill="#ffffff" />
      {/* Face Visor */}
      <rect x="17" y="23" width="30" height="19" rx="9" fill="#0c4a6e" />
      {/* Sparkling Eyes */}
      <circle cx="25.5" cy="31.5" r="3.6" fill="#38bdf8" />
      <circle cx="38.5" cy="31.5" r="3.6" fill="#38bdf8" />
      <circle cx="24.5" cy="30.2" r="1.3" fill="#ffffff" />
      <circle cx="37.5" cy="30.2" r="1.3" fill="#ffffff" />
      {/* Rosy Cheeks */}
      <ellipse cx="20.5" cy="36.5" rx="2.6" ry="1.4" fill="#fda4af" opacity="0.75" />
      <ellipse cx="43.5" cy="36.5" rx="2.6" ry="1.4" fill="#fda4af" opacity="0.75" />
      {/* Happy Smile */}
      <path d="M27.5 36.5Q32 40.5 36.5 36.5" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {/* Mini Collar Accent */}
      <path d="M23 51C23 54.5 27 57 32 57C37 57 41 54.5 41 51" fill="#38bdf8" opacity="0.9" />
    </svg>
  );
}

const QUICK_PROMPTS = [
  'Show my ticket status',
  'How do I create a ticket?',
  'How does Awaiting Info work?',
];

export default function UTKPLBot() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'there';
  const welcome = {
    role: 'assistant',
    content: `Hi ${firstName}! I'm UTKPL Bot. Ask me about your tickets, statuses, aging, or how to use the helpdesk.`,
  };

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([welcome]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  const sendMessage = async (text) => {
    const clean = (text ?? input).trim();
    if (!clean || busy) return;
    const nextHistory = [...messages, { role: 'user', content: clean }];
    setMessages(nextHistory);
    setInput('');
    setBusy(true);
    try {
      const payload = nextHistory.slice(1).map(({ role, content }) => ({ role, content }));
      const { data } = await api.post('/chat', { messages: payload });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: errMsg(e, 'Sorry, I could not reply right now. Please try again.'), error: true },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const resetChat = () => {
    setMessages([welcome]);
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="UTKPL Bot chat"
          className="animate-panel-swap fixed bottom-24 left-4 z-50 flex h-[480px] max-h-[calc(100vh-8rem)] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl lg:bottom-[8.5rem]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-brand-600 via-brand-500 to-sky-500 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="relative grid h-10 w-10 place-items-center rounded-full bg-white/15 ring-2 ring-white/30">
                <BotMascot size={32} />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-brand-600" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-semibold">UTKPL Bot</p>
                <p className="text-[11px] text-sky-100">Helpdesk AI Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                title="New chat"
                aria-label="Start new chat"
                className="rounded-lg p-1.5 text-white/85 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close UTKPL Bot"
                className="rounded-lg p-1.5 text-white/85 transition hover:bg-white/15 hover:text-white"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="smooth-scroll flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3.5">
            {messages.map((m, idx) => {
              const isUser = m.role === 'user';
              return (
                <div key={idx} className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-500 shadow-sm">
                      <BotMascot size={22} />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm ${
                      isUser
                        ? 'rounded-br-sm bg-brand-500 text-white'
                        : m.error
                          ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-700'
                          : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && !busy && (
              <div className="flex flex-wrap gap-1.5 pl-9 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-700 shadow-sm transition hover:border-brand-400 hover:bg-brand-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {busy && (
              <div className="flex items-end gap-2">
                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-500 shadow-sm">
                  <BotMascot size={22} />
                </div>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2 border-t border-slate-200 bg-white p-3"
          >
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={1000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask UTKPL Bot anything..."
              className="input max-h-24 min-h-[38px] flex-1 resize-none py-2"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="btn-primary !h-[38px] !w-[38px] shrink-0 !rounded-xl !p-0"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      {/* Floating bottom-left launcher (sits cleanly above Logout on desktop sidebar) */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close UTKPL Bot' : 'Open UTKPL Bot'}
        className="animate-bot-float fixed bottom-5 left-4 z-50 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-brand-600 via-brand-500 to-sky-500 py-1.5 pl-1.5 pr-4 text-white shadow-lg shadow-brand-500/30 ring-2 ring-white transition duration-200 hover:scale-105 hover:shadow-xl hover:shadow-brand-500/40 lg:bottom-[4.5rem]"
      >
        <span className="relative grid h-10 w-10 place-items-center rounded-full bg-white/15">
          {open ? <X size={20} /> : <BotMascot size={32} />}
          {!open && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-brand-600" />}
        </span>
        <span className="text-left leading-tight">
          <span className="block text-sm font-semibold">UTKPL Bot</span>
          <span className="block text-[10px] text-sky-100">{open ? 'Close chat' : 'Ask me'}</span>
        </span>
      </button>
    </>
  );
}
