import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { ArrowUp, Paperclip } from "lucide-react";
import { IconButton, Spinner, cx } from "../ui";

const Composer = forwardRef(function Composer(
  { value, onChange, onSend, onAttach, sending, uploading, hasDocs, disabled, placeholder },
  ref
) {
  const taRef = useRef(null);
  useImperativeHandle(ref, () => ({ focus: () => taRef.current?.focus() }), []);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !sending && !uploading && !disabled;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div
        className={cx(
          "rounded-2xl border bg-card/90 backdrop-blur-md shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)] transition-colors",
          "border-line focus-within:border-gold/45"
        )}
      >
        <label htmlFor="fq-composer" className="sr-only">Ask about your financial documents</label>
        <textarea
          id="fq-composer"
          ref={taRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSend();
            }
          }}
          placeholder={placeholder || (hasDocs ? "Ask about revenue, margins, risks, guidance…" : "Upload a PDF to ground answers in your documents, or ask a question…")}
          className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[15px] leading-relaxed text-fg placeholder:text-muted outline-none focus-visible:outline-none"
          style={{ maxHeight: 200 }}
          aria-describedby="fq-composer-hint"
        />
        <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {onAttach ? (
              <IconButton label="Upload PDF document" onClick={onAttach} disabled={uploading}>
                {uploading ? <Spinner size={16} /> : <Paperclip size={17} />}
              </IconButton>
            ) : (
              <span className="w-1" aria-hidden />
            )}
            <span id="fq-composer-hint" className="hidden sm:inline font-mono text-[11px] text-muted truncate">
              {uploading ? "Uploading document…" : sending ? "Waiting for answer…" : "Enter to send · Shift + Enter for a new line"}
            </span>
          </div>
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            aria-label="Send message"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-gold text-bg hover:bg-champagne transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-elevated disabled:text-muted"
          >
            {sending ? <Spinner size={16} className="!text-muted" /> : <ArrowUp size={18} strokeWidth={2.2} />}
          </button>
        </div>
      </div>
    </div>
  );
});

export default Composer;
