# Demo Mode

Everything for the frontend-only interactive demo lives in this folder. It is used when
`VITE_DEMO_MODE=true` and from the landing page's "Explore Interactive Demo" button.
It never calls the backend, auth, database or any AI provider.

| File | Role |
|---|---|
| `data/tcs-q1-fy27.json` | Document metadata and the curated question/answer dataset |
| `matcher.js` | Normalized keyword and intent matching, including contextual follow-ups |
| `useDemoWorkspace.js` | Same interface as `hooks/useWorkspace.js`, backed by the dataset and `localStorage` |
| `DemoWorkspacePage.jsx` | Wraps the shared `WorkspaceShell` with the demo badge, reset and architecture modal |
| `DocumentPreview.jsx` | Preloaded document details and links to cited pages of the official PDF |
| `ArchitectureModal.jsx` | Explains the Live Mode pipeline (nothing runs in the demo) |

## Updating answers

Each entry in `data/tcs-q1-fy27.json` has:

- `question`, `suggested` (shown as a starter chip), `keywords`, optional `requires` and `contextOf` (for follow-ups), `followUps`
- `answer`: Markdown with `[n]` citation markers
- `citations`: `{ marker, source_filename, page_number, section, doc_type, chunk_kind, excerpt, url }`
- `provenance`: `"prepared"` (hand-written sample) or `"recorded"` (copied from a real pipeline response)

The current answers are **prepared samples**. Every figure was checked by hand against the official
24-page TCS Q1 FY 2026-27 Fact Sheet; `excerpt` summarises the figure on that page rather than quoting it.

To use a genuine recording: ask the question in Live Mode, copy the assistant message's `content` into
`answer` and its `citations` (the RAG API now returns `marker`) into `citations`, add `url` with `#page=N`
if you want page links, and set `provenance` to `"recorded"`. The UI labels each answer by provenance.
