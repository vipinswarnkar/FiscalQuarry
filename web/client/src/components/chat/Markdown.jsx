import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CitationBadge } from "../ui";
import { citationLabel, linkifyMarkers } from "./citations";

const NUMERIC = /^[\s(−\-+]*[$€£¥₹]?\s?[\d][\d,]*(\.\d+)?\s?(%|x|bps|[BMK]|bn|mn|million|billion|thousand|trillion)?\)?\s*$/i;
const METRIC = /([$€£¥₹]\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:trillion|billion|million|thousand|bn|mn|[BMK])(?![A-Za-z]))?|\b\d[\d,]*(?:\.\d+)?\s?%)/g;
const SKIP = new Set(["code", "pre", "a", "th", "td"]);

function textOf(node) {
  if (!node) return "";
  if (node.type === "text") return node.value;
  return (node.children || []).map(textOf).join("");
}

// Tiny rehype plugin: wraps currency amounts and percentages in prose with a
// highlight span. It only re-styles text; values are never altered or converted.
function rehypeMetrics() {
  const walk = (node) => {
    if (!node.children || SKIP.has(node.tagName)) return;
    const out = [];
    for (const child of node.children) {
      if (child.type === "text" && METRIC.test(child.value)) {
        METRIC.lastIndex = 0;
        let last = 0;
        for (const m of child.value.matchAll(METRIC)) {
          if (m.index > last) out.push({ type: "text", value: child.value.slice(last, m.index) });
          out.push({ type: "element", tagName: "span", properties: { className: ["fq-metric"] }, children: [{ type: "text", value: m[0] }] });
          last = m.index + m[0].length;
        }
        if (last < child.value.length) out.push({ type: "text", value: child.value.slice(last) });
      } else {
        walk(child);
        out.push(child);
      }
    }
    node.children = out;
  };
  return (tree) => walk(tree);
}

function Markdown({ text, byMarker, activeMarker, onCite }) {
  return (
    <div className="fq-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeMetrics]}
        components={{
          a({ href = "", children, node, ...rest }) {
            const m = href.match(/^#cite-(\d+)$/);
            if (m) {
              const n = Number(m[1]);
              const c = byMarker.get(n);
              if (!c) return <span className="font-mono text-[11px] text-muted align-[0.1em]">[{n}]</span>;
              return <CitationBadge n={n} active={activeMarker === n} title={citationLabel(c)} onClick={() => onCite?.(n)} />;
            }
            return <a href={href} target="_blank" rel="noreferrer" {...rest}>{children}</a>;
          },
          table({ node, ...props }) {
            return (
              <div className="fq-table-wrap" tabIndex={0} role="region" aria-label="Table">
                <table {...props} />
              </div>
            );
          },
          td({ node, className, ...props }) {
            return <td className={NUMERIC.test(textOf(node)) ? "fq-num" : className} {...props} />;
          },
          th({ node, className, ...props }) {
            return <th className={className} {...props} />;
          },
        }}
      >
        {linkifyMarkers(text)}
      </ReactMarkdown>
    </div>
  );
}

export default memo(Markdown);
