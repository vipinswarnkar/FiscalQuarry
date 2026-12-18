// Maps a visitor's question to a curated demo entry using normalized keyword and
// intent matching. No model is called; unmatched questions get the fallback message.

const SYNONYMS = [
  [/\by\s*-?\s*o\s*-?\s*y\b/g, "yoy"],
  [/\bq\s*-?\s*o\s*-?\s*q\b/g, "qoq"],
  [/\byear[\s-]*over[\s-]*year\b|\byear[\s-]*on[\s-]*year\b/g, "yoy year on year"],
  [/\bquarter[\s-]*over[\s-]*quarter\b|\bquarter[\s-]*on[\s-]*quarter\b/g, "qoq quarter on quarter"],
  [/\bhead[\s-]*count\b/g, "headcount"],
  [/\bcr\b/g, "crore"],
  [/\bsummari[sz]e\b/g, "summarize"],
];

export function normalize(text = "") {
  let t = text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9.%$₹\s-]/g, " ");
  for (const [re, rep] of SYNONYMS) t = t.replace(re, rep);
  return ` ${t.replace(/-/g, " ").replace(/\s+/g, " ").trim()} `;
}

const has = (text, phrase) => text.includes(` ${normalize(phrase).trim()} `) || text.includes(` ${normalize(phrase).trim()}`);
const FOLLOW_UP_HINTS = [" that ", " it ", " this ", " those ", " them ", " same "];

export function matchQuestion(question, entries, lastEntryId = null) {
  const text = normalize(question);
  if (!text.trim()) return null;

  // Exact match on a curated question (suggested chips, follow-up chips)
  const exact = entries.find((e) => normalize(e.question) === text);
  if (exact) return exact;

  // Questions about years the document doesn't cover
  const years = [...text.matchAll(/\b(20\d\d)\b/g)].map((m) => Number(m[1]));
  if (years.some((y) => y >= 2028 || y < 2025)) return entries.find((e) => e.id === "future_revenue") || null;

  const pronoun = FOLLOW_UP_HINTS.some((h) => text.includes(h));
  let best = null;
  let bestScore = 0;
  for (const e of entries) {
    const inContext = lastEntryId && (e.contextOf || []).includes(lastEntryId);
    if (e.requires && !inContext && !e.requires.some((r) => text.includes(r))) continue;
    let score = 0;
    for (const k of e.keywords || []) if (has(text, k)) score += normalize(k).trim().split(" ").length;
    if (score === 0) continue;
    if (inContext) score += pronoun ? 2 : 1;
    if (score > bestScore) {
      best = e;
      bestScore = score;
    }
  }
  return best;
}
