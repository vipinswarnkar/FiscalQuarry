import { useEffect, useRef, useState } from "react";
import { FileUp, RotateCcw, Upload } from "lucide-react";
import SignalOrb from "../reactbits/SignalOrb/SignalOrb";
import { Button, ErrorBanner, StarButton, cx } from "../ui";
import { COLORS } from "../../config/brand";
import { useReducedMotion } from "../../hooks/useMediaQuery";
import Message from "./Message";
import Composer from "./Composer";

export const SUGGESTIONS = [
  "What is the company's total revenue?",
  "Summarize the financial performance.",
  "What are the operating and net profit margins?",
  "Extract the key financial metrics.",
  "What risks are mentioned in the report?",
  "Compare the reported quarterly figures.",
];

function Orb({ state, size }) {
  const reduced = useReducedMotion();
  return (
    <SignalOrb
      state={state}
      size={size}
      color={COLORS.gold2}
      highlight={COLORS.champagne}
      speed={0.7}
      intensity={0.8}
      followPointer={false}
      paused={reduced}
      ariaLabel={state === "thinking" ? "FiscalQuarry is analyzing" : "FiscalQuarry assistant"}
    />
  );
}

function EmptyChat({ hasDocs, onPick, onUpload, uploading }) {
  return (
    <div className="mx-auto max-w-3xl w-full flex flex-col items-center text-center pt-6 sm:pt-12 pb-6 fq-fade-up">
      <div className="w-[132px] sm:w-[168px]">
        <Orb state="idle" size={168} />
      </div>
      <h2 className="mt-6 font-display font-semibold text-2xl sm:text-[32px] tracking-tight text-fg">What would you like to uncover?</h2>
      <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-fg-2">
        Ask questions about your financial documents and uncover contextual, source-backed insights.
      </p>

      {!hasDocs && (
        <div className="mt-7 w-full max-w-lg rounded-2xl border border-dashed border-line bg-card/60 p-5 flex flex-col sm:flex-row items-center gap-4 text-left">
          <div className="w-10 h-10 rounded-lg border border-line bg-elevated flex items-center justify-center text-gold shrink-0">
            <FileUp size={18} aria-hidden />
          </div>
          <p className="flex-1 text-[13.5px] leading-relaxed text-fg-2">
            No document is attached to this analysis yet. Upload a PDF filing so answers can cite it.
          </p>
          <StarButton size="sm" onClick={onUpload} disabled={uploading}>
            <Upload size={15} aria-hidden /> Upload First Document
          </StarButton>
        </div>
      )}

      <div className="mt-8 w-full grid sm:grid-cols-2 gap-2.5 text-left">
        {SUGGESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onPick(q)}
            className="group text-left rounded-xl border border-line bg-card px-4 py-3 text-[14px] text-fg-2 hover:text-fg hover:border-gold/40 hover:bg-elevated transition-colors cursor-pointer"
          >
            <span className="font-mono text-gold/80 mr-2" aria-hidden>›</span>
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ChatView({ ws, onUploadClick, focus, onCite }) {
  const [input, setInput] = useState("");
  const [dragging, setDragging] = useState(false);
  const bottomRef = useRef(null);
  const composerRef = useRef(null);
  const messages = ws.activeChat.messages || [];
  const empty = messages.length === 0;

  const scrollRef = useRef(null);
  useEffect(() => {
    if (messages.length === 0) scrollRef.current?.scrollTo({ top: 0 });
    else bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [ws.activeChatId, ws.sending, messages.length]);

  useEffect(() => setInput(""), [ws.activeChatId]);

  async function submit(text = input) {
    if (!text.trim()) return;
    setInput("");
    const ok = await ws.send(text);
    if (!ok) setInput(text);
  }

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) ws.uploadFile(file);
  };

  return (
    <div
      className="relative flex-1 min-h-0 flex flex-col"
      onDragOver={(e) => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
      onDrop={onDrop}
    >
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6" role="log" aria-live="polite" aria-label="Conversation">
        {empty ? (
          <EmptyChat
            hasDocs={ws.currentDocs.length > 0}
            uploading={ws.uploading}
            onUpload={onUploadClick}
            onPick={(q) => {
              setInput(q);
              composerRef.current?.focus();
            }}
          />
        ) : (
          <div className="mx-auto max-w-3xl w-full py-6 sm:py-8 space-y-7">
            {messages.map((m) => (
              <Message key={m.id} msg={m} focusedMarker={focus.messageId === m.id ? focus.marker : null} onCite={onCite} />
            ))}
            {ws.sending && (
              <div className="flex items-center gap-3 fq-fade-up" role="status">
                <div className="w-9 shrink-0 -ml-1"><Orb state="thinking" size={36} /></div>
                <span className="text-[14px] text-fg-2">Analyzing your financial documents...</span>
              </div>
            )}
          </div>
        )}
        <div ref={bottomRef} className="h-2" />
      </div>

      <div className="shrink-0 px-3 sm:px-6 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 bg-gradient-to-t from-bg via-bg/95 to-transparent">
        <div className="mx-auto max-w-3xl space-y-2 mb-2">
          <ErrorBanner
            message={ws.chatError?.message}
            onDismiss={() => ws.setChatError(null)}
            action={
              ws.chatError?.text ? (
                <Button size="sm" variant="ghost" className="!h-6 !px-2 text-[12px] !text-fg" onClick={() => submit(ws.chatError.text)} disabled={ws.sending}>
                  <RotateCcw size={13} aria-hidden /> Try again
                </Button>
              ) : null
            }
          />
          <ErrorBanner message={ws.uploadError} onDismiss={() => ws.setUploadError("")} />
        </div>
        <Composer
          ref={composerRef}
          value={input}
          onChange={setInput}
          onSend={() => submit()}
          onAttach={onUploadClick}
          sending={ws.sending}
          uploading={ws.uploading}
          hasDocs={ws.currentDocs.length > 0}
          disabled={!ws.activeChatId}
        />
      </div>

      <div
        className={cx(
          "pointer-events-none absolute inset-3 rounded-2xl border-2 border-dashed border-gold/50 bg-bg/80 backdrop-blur-sm flex items-center justify-center transition-opacity",
          dragging ? "opacity-100" : "opacity-0"
        )}
        aria-hidden
      >
        <p className="flex items-center gap-2 font-display text-lg text-fg"><FileUp className="text-gold" aria-hidden /> Drop a PDF to add it to this analysis</p>
      </div>
    </div>
  );
}
