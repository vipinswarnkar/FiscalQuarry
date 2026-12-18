import { memo, useMemo, useState } from "react";
import { Check, Copy, ExternalLink, FileText, RotateCcw } from "lucide-react";
import { LogoMark } from "../brand/Logo";
import { cx } from "../ui";
import Markdown from "./Markdown";
import { citationLabel, mapCitations } from "./citations";

function SourceDetail({ c }) {
  const rows = [
    ["File", c.source_filename],
    ["Page", c.page_number],
    ["Section", c.section],
    ["Type", c.doc_type],
    ["Chunk", c.chunk_kind],
  ].filter(([, v]) => v !== undefined && v !== null && v !== "");
  return (
    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border border-gold/25 bg-gold/[0.04] px-3.5 py-3 text-[12.5px] fq-fade-up">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="font-mono text-[10.5px] uppercase tracking-wider text-muted pt-0.5">{k}</dt>
          <dd className="text-fg break-words">{String(v)}</dd>
        </div>
      ))}
      {c.excerpt && (
        <div className="contents">
          <dt className="font-mono text-[10.5px] uppercase tracking-wider text-muted pt-0.5">On page</dt>
          <dd className="text-fg-2 break-words">{c.excerpt}</dd>
        </div>
      )}
      {c.url && (
        <div className="col-span-2 pt-1.5">
          <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12.5px] text-gold hover:text-champagne underline-offset-4 hover:underline">
            <ExternalLink size={13} aria-hidden /> Open the original PDF{c.page_number != null ? ` at page ${c.page_number}` : ""}
          </a>
        </div>
      )}
    </dl>
  );
}

const PROVENANCE = {
  prepared: "Prepared sample answer, checked against the fact sheet. Not a recorded pipeline output.",
  recorded: "Recorded output from the live FiscalQuarry RAG pipeline.",
  fallback: "Outside the curated demo question set.",
};

function AssistantMessage({ msg, focusedMarker, onCite, onRegenerate }) {
  const [copied, setCopied] = useState(false);
  const { byMarker, entries } = useMemo(() => mapCitations(msg.content, msg.citations), [msg.content, msg.citations]);
  const activeMarker = focusedMarker ?? null;
  const active = entries.find((e) => e.marker != null && e.marker === activeMarker);

  const cite = (n) => {
    const next = activeMarker === n ? null : n;
    onCite?.(msg.id, next);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <article className="flex gap-3 sm:gap-4 group" aria-label="FiscalQuarry answer">
      <div className="shrink-0 pt-0.5"><LogoMark size={28} /></div>
      <div className="flex-1 min-w-0">
        <Markdown text={msg.content + (msg.streaming ? " ▍" : "")} byMarker={byMarker} activeMarker={activeMarker} onCite={cite} />

        {entries.length > 0 && (
          <div className="mt-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted mb-2">Sources · {entries.length}</p>
            <div className="flex flex-wrap gap-1.5">
              {entries.map((c, i) => {
                const on = c.marker != null && c.marker === activeMarker;
                return (
                  <button
                    key={`${c.chunk_id ?? i}-${i}`}
                    type="button"
                    disabled={c.marker == null}
                    onClick={() => c.marker != null && cite(c.marker)}
                    aria-pressed={on}
                    className={cx(
                      "inline-flex items-center gap-1.5 max-w-full h-7 pl-1.5 pr-2.5 rounded-md border text-[12px] transition-colors",
                      on ? "border-gold/60 bg-gold/10 text-fg" : "border-line bg-card text-fg-2 hover:text-fg hover:border-[#343b47]",
                      c.marker != null ? "cursor-pointer" : "cursor-default"
                    )}
                  >
                    {c.marker != null ? (
                      <span className="font-mono text-[10.5px] font-semibold text-gold bg-gold/10 rounded px-1">{c.marker}</span>
                    ) : (
                      <FileText size={13} className="text-muted" aria-hidden />
                    )}
                    <span className="truncate">{citationLabel(c)}</span>
                  </button>
                );
              })}
            </div>
            {active && <SourceDetail c={active} />}
          </div>
        )}

        {msg.demo?.provenance && !msg.streaming && (
          <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">{PROVENANCE[msg.demo.provenance]}</p>
        )}

        {!msg.streaming && <div className="mt-2 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1.5 h-7 px-2 rounded-md text-[12px] text-muted hover:text-fg hover:bg-elevated cursor-pointer"
          >
            {copied ? <Check size={13} className="text-success" aria-hidden /> : <Copy size={13} aria-hidden />}
            {copied ? "Copied" : "Copy"}
          </button>
          {onRegenerate && msg.demo?.entryId && (
            <button
              type="button"
              onClick={() => onRegenerate(msg.id)}
              title="Replays the same prepared answer"
              className="inline-flex items-center gap-1.5 h-7 px-2 rounded-md text-[12px] text-muted hover:text-fg hover:bg-elevated cursor-pointer"
            >
              <RotateCcw size={13} aria-hidden /> Regenerate
            </button>
          )}
        </div>}
      </div>
    </article>
  );
}

function Message({ msg, focusedMarker, onCite, onRegenerate }) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-md border border-line bg-elevated px-4 py-2.5 text-[15px] leading-relaxed text-fg whitespace-pre-wrap break-words">
          {msg.content}
        </div>
      </div>
    );
  }
  return <AssistantMessage msg={msg} focusedMarker={focusedMarker} onCite={onCite} onRegenerate={onRegenerate} />;
}

export default memo(Message);
