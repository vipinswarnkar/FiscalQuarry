import { useState } from "react";
import { ExternalLink, FileText, FolderOpen, Info, Plus, RotateCcw, X } from "lucide-react";
import SignalOrb from "../reactbits/SignalOrb/SignalOrb";
import { Button, EmptyState, IconButton, StatusBadge, cx } from "../ui";
import { COLORS } from "../../config/brand";
import { useReducedMotion } from "../../hooks/useMediaQuery";
import { mapCitations } from "../chat/citations";

function DocumentsTab({ ws, onUploadClick, onOpenLibrary, onRetry }) {
  const reduced = useReducedMotion();
  const docs = ws.currentDocs;
  const parsing = docs.filter((d) => d.status === "parsing").length;

  return (
    <div className="p-3.5 space-y-3">
      {parsing > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-gold/25 bg-gold/[0.05] p-3" role="status">
          <div className="w-8 shrink-0">
            <SignalOrb state="thinking" size={32} color={COLORS.gold2} highlight={COLORS.champagne} speed={0.7} intensity={0.8} followPointer={false} paused={reduced} ariaLabel="Processing documents" />
          </div>
          <p className="text-[12.5px] leading-snug text-fg-2">
            Processing {parsing} document{parsing > 1 ? "s" : ""}. Questions can be asked once every attached document is ready.
          </p>
        </div>
      )}

      {docs.length === 0 ? (
        <EmptyState icon={FileText} title="No documents attached" className="!py-8">
          Attach a PDF so answers can cite it.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {docs.map((d) => (
            <li key={d.id} className="rounded-xl border border-line bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-medium leading-snug text-fg break-all">{d.filename}</p>
                <StatusBadge status={d.status} className="shrink-0" />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-mono text-[11px] text-muted">{new Date(d.created_at).toLocaleDateString()}</span>
                {d.status === "failed" && (
                  <button type="button" onClick={() => onRetry(d)} className="inline-flex items-center gap-1 text-[12px] text-gold hover:text-champagne cursor-pointer">
                    <RotateCcw size={12} aria-hidden /> Retry
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {ws.demo ? (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button size="sm" variant="secondary" onClick={onOpenLibrary}><FileText size={14} aria-hidden /> Preview</Button>
          <a href={ws.demo.document.url} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-[13px] text-fg-2 hover:text-fg hover:bg-elevated">
            <ExternalLink size={14} aria-hidden /> Original PDF
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button size="sm" variant="secondary" onClick={onUploadClick} loading={ws.uploading}><Plus size={14} aria-hidden /> Upload PDF</Button>
          <Button size="sm" variant="ghost" onClick={onOpenLibrary}><FolderOpen size={14} aria-hidden /> Library</Button>
        </div>
      )}
    </div>
  );
}

function SourcesTab({ ws, focus, onFocus }) {
  const answers = (ws.activeChat.messages || []).filter((m) => m.role === "assistant" && Array.isArray(m.citations) && m.citations.length);
  if (answers.length === 0) {
    return (
      <EmptyState icon={Info} title="No sources yet" className="!py-10">
        Sources cited by answers in this analysis will be listed here.
      </EmptyState>
    );
  }
  return (
    <div className="p-3.5 space-y-5">
      {answers.map((m, ai) => {
        const { entries } = mapCitations(m.content, m.citations);
        return (
          <section key={m.id}>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted mb-2">Answer {ai + 1}</p>
            <ul className="space-y-1.5">
              {entries.map((c, i) => {
                const on = focus.messageId === m.id && c.marker != null && focus.marker === c.marker;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={c.marker == null}
                      onClick={() => onFocus(m.id, on ? null : c.marker)}
                      className={cx(
                        "w-full text-left rounded-lg border p-2.5 transition-colors",
                        on ? "border-gold/50 bg-gold/[0.06]" : "border-line bg-card hover:border-[#343b47]",
                        c.marker != null && "cursor-pointer"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {c.marker != null && <span className="font-mono text-[10.5px] font-semibold text-gold bg-gold/10 rounded px-1">{c.marker}</span>}
                        <span className="text-[12.5px] text-fg truncate">{c.source_filename || "Document"}</span>
                      </span>
                      <span className="mt-1 block font-mono text-[11px] text-muted">
                        {[c.page_number != null && `p. ${c.page_number}`, c.section, c.chunk_kind].filter(Boolean).join(" · ") || "No page or section metadata"}
                      </span>
                      {on && c.excerpt && <span className="mt-1.5 block text-[12px] text-fg-2">{c.excerpt}</span>}
                    </button>
                    {on && c.url && (
                      <a href={c.url} target="_blank" rel="noreferrer" className="mt-1 ml-1 inline-flex items-center gap-1 text-[12px] text-gold hover:text-champagne">
                        <ExternalLink size={12} aria-hidden /> Open page {c.page_number}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <p className="text-[11.5px] leading-relaxed text-muted border-t border-line pt-3">
        {ws.demo
          ? "Demo citations point to pages of the official TCS fact sheet that were checked by hand. No retrieval scores are shown because no retrieval runs in the demo."
          : "The API returns file, page, section and chunk type for each source. Excerpt text and retrieval scores are not returned, so they are not shown."}
      </p>
    </div>
  );
}

export default function ContextPanel({ ws, onClose, onUploadClick, onOpenLibrary, onRetry, focus, onFocus, tab, onTab }) {
  return (
    <div className="h-full flex flex-col bg-bg-2">
      <div className="h-14 shrink-0 flex items-center justify-between border-b border-line pl-2 pr-2">
        <div role="tablist" aria-label="Context" className="flex gap-1">
          {[["docs", `Documents · ${ws.currentDocs.length}`], ["sources", "Sources"]].map(([k, label]) => (
            <button
              key={k}
              role="tab"
              type="button"
              aria-selected={tab === k}
              onClick={() => onTab(k)}
              className={cx("h-8 px-3 rounded-md text-[13px] transition-colors cursor-pointer", tab === k ? "bg-elevated text-fg" : "text-fg-2 hover:text-fg")}
            >
              {label}
            </button>
          ))}
        </div>
        <IconButton label="Close panel" size={32} onClick={onClose}><X size={16} /></IconButton>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto" role="tabpanel">
        {tab === "docs" ? (
          <DocumentsTab ws={ws} onUploadClick={onUploadClick} onOpenLibrary={onOpenLibrary} onRetry={onRetry} />
        ) : (
          <SourcesTab ws={ws} focus={focus} onFocus={onFocus} />
        )}
      </div>
    </div>
  );
}
