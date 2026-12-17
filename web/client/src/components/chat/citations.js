// Citation helpers. The backend's answer text contains inline [n] markers and
// `citations` lists the sources those markers resolve to, ordered by marker.
// Newer RAG API responses include `marker` on each citation; for older saved
// messages we only infer the mapping when it is unambiguous.

export function markersInText(text = "") {
  const withoutCode = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
  return [...new Set([...withoutCode.matchAll(/\[(\d+)\](?!\()/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);
}

export function mapCitations(text, citations) {
  const list = Array.isArray(citations) ? citations : [];
  if (list.length === 0) return { byMarker: new Map(), entries: [] };
  if (list.every((c) => c.marker != null)) {
    const entries = list.map((c) => ({ marker: Number(c.marker), ...c }));
    return { byMarker: new Map(entries.map((e) => [e.marker, e])), entries };
  }
  const markers = markersInText(text);
  if (markers.length === list.length) {
    const entries = list.map((c, i) => ({ ...c, marker: markers[i] }));
    return { byMarker: new Map(entries.map((e) => [e.marker, e])), entries };
  }
  // Ambiguous: show the sources, but do not link inline markers to them.
  return { byMarker: new Map(), entries: list.map((c) => ({ ...c, marker: null })) };
}

// Turn [n] into markdown links (#cite-n) outside code so the renderer can swap in badges.
export function linkifyMarkers(text = "") {
  return text
    .split(/(```[\s\S]*?```)/g)
    .map((part) => (part.startsWith("```") ? part : part.replace(/\[(\d+)\](?!\()/g, "[$1](#cite-$1)")))
    .join("");
}

export function citationLabel(c) {
  const file = c.source_filename || "Document";
  const page = c.page_number != null && c.page_number !== "" ? ` · p. ${c.page_number}` : "";
  return `${file}${page}`;
}
