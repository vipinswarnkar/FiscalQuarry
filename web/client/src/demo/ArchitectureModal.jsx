import {
  ArrowDown, BadgeCheck, Binary, Combine, Database, DatabaseZap, Eye, FileStack, FileUp, Filter, History, Layers, ListFilter,
  ScanText, Scissors, ShieldCheck, Sparkles, Split, Table2, UserX, X,
} from "lucide-react";
import { IconButton, Modal } from "../components/ui";

const STAGES = [
  [FileUp, "PDF ingestion", "Upload is de-duplicated by SHA-256 content hash."],
  [ScanText, "Docling parsing", "Layout-aware PDF parsing, cached to disk."],
  [Table2, "Structured table extraction", "Tables kept as markdown; each row becomes its own chunk."],
  [Scissors, "Semantic chunking", "Heading-aware, token-bounded chunks."],
  [Binary, "Jina embeddings", "jina-embeddings-v3."],
  [Database, "Qdrant vector storage", "Tagged by document_id for scoped search."],
  [Split, "Query rewriting and decomposition", "Follow-ups made standalone; compound questions split."],
  [Combine, "BM25 + dense vector hybrid retrieval", "Keyword and semantic results combined."],
  [ListFilter, "Cohere reranking", "rerank-v3.5 reorders candidates."],
  [Filter, "Chunk deduplication", "Near-identical chunks collapsed."],
  [Sparkles, "Gemini answer generation", "Grounded only in retrieved context."],
  [BadgeCheck, "Source citations", "[n] markers resolved to file, page and section."],
];

const FEATURES = [
  [DatabaseZap, "Semantic caching", "Similar repeat questions can reuse a cached answer."],
  [UserX, "PII detection", "Emails, phone numbers, IDs and keys are screened out of questions."],
  [ShieldCheck, "Input guardrails", "An LLM classifier flags off-topic and jailbreak attempts."],
  [FileStack, "Document-scoped retrieval", "Only documents attached to the analysis are searched."],
  [History, "Conversation-aware rewriting", "Recent turns turn follow-ups into standalone queries."],
  [Layers, "Financial table understanding", "Row chunks are hydrated back to the full table for the answer."],
  [Eye, "LangSmith observability", "Pipeline stages are traced for latency and token usage."],
];

export default function ArchitectureModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="fq-arch-title" className="!max-w-3xl max-h-[88vh] flex flex-col">
      <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-line">
        <div>
          <p className="fq-eyebrow">Architecture</p>
          <h2 id="fq-arch-title" className="mt-1.5 font-display font-semibold text-xl text-fg">How the full FiscalQuarry pipeline works</h2>
          <p className="mt-1.5 text-[13.5px] text-fg-2">
            This describes Live Mode. None of these stages run in the interactive demo, which replays prepared answers.
          </p>
        </div>
        <IconButton label="Close" onClick={onClose}><X size={18} /></IconButton>
      </div>
      <div className="overflow-y-auto px-6 py-5 grid md:grid-cols-[1.15fr_1fr] gap-6">
        <ol className="relative">
          {STAGES.map(([Icon, title, text], i) => (
            <li key={title} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className="w-8 h-8 rounded-full border border-gold/40 bg-card flex items-center justify-center text-gold shrink-0">
                  <Icon size={15} aria-hidden />
                </span>
                {i < STAGES.length - 1 && <ArrowDown size={12} className="my-0.5 text-gold/50" aria-hidden />}
              </div>
              <div className="pb-2 pt-1">
                <p className="text-[14px] font-medium text-fg"><span className="font-mono text-[11px] text-gold mr-2">{String(i + 1).padStart(2, "0")}</span>{title}</p>
                <p className="text-[12.5px] text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted mb-3">Also in the pipeline</p>
          <ul className="space-y-2.5">
            {FEATURES.map(([Icon, title, text]) => (
              <li key={title} className="rounded-xl border border-line bg-card p-3.5 flex gap-3">
                <Icon size={16} className="text-gold mt-0.5 shrink-0" aria-hidden />
                <div>
                  <p className="text-[13.5px] font-medium text-fg">{title}</p>
                  <p className="text-[12.5px] text-fg-2">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  );
}
