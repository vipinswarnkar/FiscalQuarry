import { useMemo, useState } from "react";
import { CheckCircle2, FileText, FileUp, Link2, RotateCcw, Search, Upload } from "lucide-react";
import SpotlightCard from "../reactbits/SpotlightCard/SpotlightCard";
import { Button, EmptyState, ErrorBanner, Spinner, StarButton, StatusBadge, cx } from "../ui";
import { spotlightProps } from "../reactbits/presets";

const FILTERS = [
  ["all", "All"],
  ["ready", "Ready"],
  ["parsing", "Parsing"],
  ["failed", "Failed"],
];

export function Dropzone({ onFile, uploading, compact }) {
  const [over, setOver] = useState(false);
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) onFile(f); }}
      className={cx(
        "relative flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 rounded-2xl border border-dashed text-center sm:text-left cursor-pointer transition-colors focus-within:border-gold/60",
        compact ? "px-5 py-5" : "px-6 py-8",
        over ? "border-gold/70 bg-gold/[0.06]" : "border-line bg-card/50 hover:border-[#3a414d]"
      )}
    >
      <input
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        disabled={uploading}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }}
      />
      <span className="w-11 h-11 rounded-xl border border-line bg-elevated flex items-center justify-center text-gold shrink-0">
        {uploading ? <Spinner size={18} /> : <FileUp size={19} aria-hidden />}
      </span>
      <span>
        <span className="block text-[14.5px] font-medium text-fg">{uploading ? "Uploading document…" : "Drop a PDF here, or click to choose a file"}</span>
        <span className="block mt-0.5 text-[12.5px] text-muted">PDF only. It is added to the current analysis and processed in the background.</span>
      </span>
    </label>
  );
}

function fmtDate(v) {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function DocumentLibrary({ ws, onUploadClick, onRetry }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const attached = useMemo(() => new Set(ws.currentDocs.map((d) => d.id)), [ws.currentDocs]);

  const docs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ws.library.filter((d) => (filter === "all" || d.status === filter) && (!q || d.filename.toLowerCase().includes(q)));
  }, [ws.library, query, filter]);

  const counts = useMemo(() => {
    const c = { all: ws.library.length, ready: 0, parsing: 0, failed: 0 };
    ws.library.forEach((d) => { if (c[d.status] !== undefined) c[d.status] += 1; });
    return c;
  }, [ws.library]);

  async function attach(id) {
    setBusyId(id);
    setActionError("");
    try {
      await ws.attachDocument(id);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const none = ws.libraryLoaded && ws.library.length === 0;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="fq-eyebrow">Documents</p>
            <h1 className="mt-2 font-display font-semibold text-2xl sm:text-[28px] tracking-tight text-fg">Document library</h1>
            <p className="mt-1.5 text-[14px] text-fg-2">
              Every PDF you have uploaded. Attach any ready document to <span className="text-fg">{ws.activeChat.title || "the current analysis"}</span>.
            </p>
          </div>
          {none ? (
            <StarButton onClick={onUploadClick} disabled={ws.uploading}><Upload size={16} aria-hidden /> Upload First Document</StarButton>
          ) : (
            <Button variant="primary" onClick={onUploadClick} loading={ws.uploading}><Upload size={16} aria-hidden /> Upload document</Button>
          )}
        </div>

        <div className="mt-6"><Dropzone onFile={ws.uploadFile} uploading={ws.uploading} /></div>
        <div className="mt-3 space-y-2">
          <ErrorBanner message={ws.uploadError} onDismiss={() => ws.setUploadError("")} />
          <ErrorBanner message={actionError || ws.libraryError} onDismiss={() => setActionError("")} />
        </div>

        {!none && (
          <div className="mt-7 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative sm:w-72">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by file name"
                aria-label="Search documents"
                className="w-full h-10 rounded-lg border border-line bg-bg-2 pl-9 pr-3 text-[14px] text-fg placeholder:text-muted outline-none focus:border-gold/50"
              />
            </div>
            <div role="radiogroup" aria-label="Filter by status" className="inline-flex rounded-lg border border-line bg-bg-2 p-0.5 self-start">
              {FILTERS.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={filter === k}
                  onClick={() => setFilter(k)}
                  className={cx(
                    "h-8 px-3 rounded-md text-[13px] transition-colors cursor-pointer",
                    filter === k ? "bg-elevated text-fg" : "text-fg-2 hover:text-fg"
                  )}
                >
                  {label} <span className="font-mono text-[11px] text-muted ml-1">{counts[k]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5">
          {!ws.libraryLoaded ? (
            <div className="flex items-center gap-2 text-fg-2 text-sm py-10 justify-center"><Spinner /> Loading documents…</div>
          ) : none ? (
            <EmptyState icon={FileText} title="No documents yet">
              Upload a 10-K, 10-Q, annual report or earnings document to start researching it.
            </EmptyState>
          ) : docs.length === 0 ? (
            <EmptyState icon={Search} title="No matching documents">Try a different search or status filter.</EmptyState>
          ) : (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {docs.map((d) => {
                const isAttached = attached.has(d.id);
                return (
                  <li key={d.id}>
                    <SpotlightCard {...spotlightProps} intensity={0.1} className="!p-5 !rounded-xl h-full flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <span className="w-9 h-9 rounded-lg border border-line bg-elevated flex items-center justify-center text-fg-2 shrink-0">
                          <FileText size={17} aria-hidden />
                        </span>
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="mt-4 text-[14.5px] font-medium leading-snug text-fg break-all line-clamp-2" title={d.filename}>{d.filename}</p>
                      {fmtDate(d.created_at) && <p className="mt-1 font-mono text-[11.5px] text-muted">Uploaded {fmtDate(d.created_at)}</p>}

                      <div className="mt-auto pt-4 flex items-center gap-2 flex-wrap">
                        {isAttached ? (
                          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-success"><CheckCircle2 size={14} aria-hidden /> In this analysis</span>
                        ) : d.status === "failed" ? null : (
                          <Button size="sm" variant="outline" onClick={() => attach(d.id)} loading={busyId === d.id} disabled={!ws.activeChatId}>
                            <Link2 size={14} aria-hidden /> Attach to analysis
                          </Button>
                        )}
                        {d.status === "failed" && (
                          <Button size="sm" variant="ghost" onClick={() => onRetry(d)} disabled={ws.uploading} title="Choose the same PDF again to retry processing">
                            <RotateCcw size={14} aria-hidden /> Retry
                          </Button>
                        )}
                      </div>
                    </SpotlightCard>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
