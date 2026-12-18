import { useMemo } from "react";
import { CheckCircle2, ExternalLink, FileText } from "lucide-react";
import SpotlightCard from "../components/reactbits/SpotlightCard/SpotlightCard";
import { spotlightProps } from "../components/reactbits/presets";

// Preview of the preloaded fact sheet. The PDF itself stays on tcs.com (it is not
// bundled), so pages open in a new tab at the cited page.
export default function DocumentPreview({ document: doc, entries, onAsk }) {
  const pages = useMemo(() => {
    const map = new Map();
    for (const e of entries) {
      for (const c of e.citations || []) {
        if (c.page_number == null) continue;
        const p = map.get(c.page_number) || { page: c.page_number, section: c.section, url: c.url, facts: new Set(), questions: [] };
        if (c.excerpt) p.facts.add(c.excerpt);
        if (e.suggested && !p.questions.includes(e.question)) p.questions.push(e.question);
        map.set(c.page_number, p);
      }
    }
    return [...map.values()].sort((a, b) => a.page - b.page);
  }, [entries]);

  const meta = [
    ["Company", doc.company],
    ["Reporting period", doc.period],
    ["Document type", doc.docType],
    ["Total pages", doc.pages],
  ];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8">
        <p className="fq-eyebrow">Preloaded document</p>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <h1 className="font-display font-semibold text-2xl sm:text-[28px] tracking-tight text-fg">{doc.filename.replace(/\.pdf$/i, "")}</h1>
          <a
            href={doc.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-gold text-bg font-semibold text-sm hover:bg-champagne"
          >
            <ExternalLink size={16} aria-hidden /> Open original PDF
          </a>
        </div>

        <div className="mt-6 grid md:grid-cols-[1.1fr_1fr] gap-4">
          <div className="rounded-2xl border border-line bg-card p-5 flex gap-4">
            <div className="w-16 h-20 rounded-md border border-line bg-bg-2 flex flex-col items-center justify-center text-gold shrink-0">
              <FileText size={22} aria-hidden />
              <span className="mt-1 font-mono text-[10px] text-muted">PDF</span>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[13.5px]">
              {meta.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-fg">{v}</dd>
                </div>
              ))}
              <dt className="text-muted">Status</dt>
              <dd className="inline-flex items-center gap-1.5 text-success"><CheckCircle2 size={14} aria-hidden /> {doc.status}</dd>
            </dl>
          </div>
          <div className="rounded-2xl border border-dashed border-line p-5 text-[13.5px] leading-relaxed text-fg-2">
            In Live Mode a PDF like this is parsed with Docling, split into text and table-row chunks, embedded with Jina and indexed in Qdrant. In this demo the
            document is shown as already indexed; nothing is processed in your browser. Page links open the official file published by TCS.
          </div>
        </div>

        <h2 className="mt-9 font-display font-semibold text-lg text-fg">Pages cited by the demo answers</h2>
        <p className="mt-1 text-[13.5px] text-fg-2">Each figure below was checked by hand against the page it links to (summarised, not quoted verbatim).</p>
        <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {pages.map((p) => (
            <li key={p.page}>
              <SpotlightCard {...spotlightProps} intensity={0.1} className="!p-5 !rounded-xl h-full flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-gold">Page {p.page} of {doc.pages}</span>
                  <a href={p.url} target="_blank" rel="noreferrer" aria-label={`Open page ${p.page} of the original PDF`} className="text-fg-2 hover:text-gold">
                    <ExternalLink size={15} />
                  </a>
                </div>
                <p className="mt-2 text-[14.5px] font-medium text-fg">{p.section}</p>
                <ul className="mt-2 space-y-1 text-[12.5px] text-fg-2">
                  {[...p.facts].slice(0, 3).map((f) => <li key={f} className="leading-snug">{f}</li>)}
                </ul>
                {p.questions[0] && (
                  <button type="button" onClick={() => onAsk(p.questions[0])} className="mt-auto pt-4 self-start text-left text-[12.5px] text-gold hover:text-champagne cursor-pointer">
                    Ask: {p.questions[0]}
                  </button>
                )}
              </SpotlightCard>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
