<p align="center">
  <img src="web/client/src/assets/branding/fiscalquarry-wordmark.svg" alt="FiscalQuarry" width="280" />
</p>

# FiscalQuarry

**Unearth Financial Intelligence.**

*FiscalQuarry — Advanced RAG-Powered Financial Intelligence Platform*

FiscalQuarry is an AI-powered financial document intelligence platform. It turns annual reports, quarterly filings, earnings material and other financial documents into contextual, source-backed answers using Retrieval-Augmented Generation. Upload a PDF, attach it to an analysis, and ask questions in plain English, for example "What was operating margin last quarter?" or "What risks does the report mention?". Every answer is grounded in the uploaded documents, with inline citations that point to the file, page and section they came from.

> FiscalQuarry is a rebrand and redesign of **[FinSage](https://github.com/adityavidiyala/FinSage)** by Aditya Vidiyala (MIT License). The retrieval pipeline and backend services come from that project; see [Attribution](#attribution).

<p align="center">
  <a href="https://github.com/user-attachments/assets/4a1bb373-0e71-49a4-a3ab-8565840488cc">Watch the demo (recorded under the original FinSage name)</a>
</p>

### Try it

- **Interactive demo:** _coming soon — public URL will be added here after the Vercel deployment_
- **Video of the live pipeline:** [watch the demo](https://github.com/user-attachments/assets/4a1bb373-0e71-49a4-a3ab-8565840488cc)
- **Repository:** https://github.com/vipinswarnkar/FiscalQuarry

> **Why a demo instead of a hosted app?** The full app needs two Python services, a PostgreSQL database, a Qdrant vector store and paid model APIs (Gemini, Jina, Cohere). To keep running costs at zero, the backend isn't hosted publicly. The hosted version is a frontend-only **interactive demo** with prepared answers about one real financial document. **It does not perform live inference.** The video shows the real pipeline running end to end.

---

## Problem statement

Financial professionals, analysts, researchers and students spend significant time manually searching lengthy annual reports, earnings statements and complex filings. Traditional document search relies on keywords and struggles with context, financial tables and the relationships between pieces of information. Generic AI chatbots can produce financial answers with no reliable reference to a source document.

## Proposed solution

FiscalQuarry answers questions only from the documents you upload, and shows where each claim came from:

- **Tables are retrieved at row-level precision.** A table such as a debt-maturity schedule or segment-revenue table is split into per-row chunks at ingestion, so a query about one line item competes for retrieval on its own. The full table is hydrated back at generation time so the model still sees complete context.
- **Retrieval is hybrid, not just vector search.** BM25 (keyword) and dense vector search run together and are combined, then reranked with Cohere. Vector search alone misses exact-match queries (tickers, specific dollar figures) that keyword search catches.
- **Every claim is cited.** The model is instructed to cite `[n]` after every claim, and those markers are resolved back to real chunk metadata (filename, page, section).
- **It says when it does not know.** A guardrail layer screens questions before generation, and the model is instructed to say when the documents do not cover a question rather than guess.
- **Multi-document aware.** Filings from different companies or fiscal calendars can be attached to the same analysis; compound questions are decomposed and retrieved separately.

---

## Architecture

FiscalQuarry is two separate services plus a frontend — a deliberate split between *stateful* (auth, conversations, documents) and *stateless* (pure RAG) concerns:

```mermaid
flowchart TD
    A[React + Vite Frontend] -->|JWT auth| B["web/server<br/>(FastAPI · Postgres)"]
    B -->|"/query (stateless RPC)"| C["api<br/>(FastAPI · RAG Pipeline)"]
    C --> D[(Qdrant<br/>Vector Store)]
    C --> E[BM25 Index<br/>per document]
    C --> F[Jina Embeddings]
    C --> G[Cohere Rerank]
    C --> H[Gemini LLM]
    B --> I[(PostgreSQL<br/>users · conversations ·<br/>messages · documents)]
```

- **`web/client`** — React + Vite frontend (FiscalQuarry design system, React Bits components). Landing page, sign-in/registration, and a research workspace: analyses (conversations) with search, pin, rename and delete; a document library with drag-and-drop upload, status filters and retry for failed documents; answers rendered with inline citation badges, financial tables and a sources panel.
- **`web/server`** — Stateful FastAPI service. Owns users, conversations, messages, and document metadata in Postgres. Enforces per-user data isolation. Parses and indexes uploaded PDFs as a background task, then proxies chat messages to the model API.
- **`api`** — Stateless FastAPI service that wraps the actual RAG pipeline. Takes a question + a list of `document_id`s + recent history, returns an answer + citations. Knows nothing about users or sessions — every request carries everything it needs.
- **`src/finance_rag`** — The pipeline itself: ingestion, indexing, retrieval, generation, guardrails, and caching, as independent, composable modules.

---

## How the pipeline works

**1. Ingestion** (`finance_rag.ingestion`)
PDF → [`docling`](https://github.com/DS4SD/docling) parse (cached to disk so re-runs skip re-parsing) → heading-aware, token-bounded semantic chunking. Tables are handled specially: each row becomes its own retrievable chunk (`[Heading + column headers + one row]`), while the full markdown table is preserved in metadata for reconstruction at answer time.

**2. Indexing** (`finance_rag.indexing`)
Chunks are embedded with **Jina Embeddings** (`jina-embeddings-v3`, cloud-hosted — local CPU embedding was a 6+ minute bottleneck per document) and upserted into **Qdrant**, tagged with `document_id` for per-conversation filtering. Documents are also cached to disk as LangChain `Document` objects so the BM25 index can be rebuilt instantly without re-embedding.

**3. Retrieval** (`finance_rag.retrieval`)
- **Query decomposition**: compound or multi-company questions are broken into 2–4 focused sub-queries by an LLM planning call before retrieval, so each part gets its own retrieval pass instead of relying on one query to surface everything.
- **Hybrid search**: BM25 and Qdrant vector search run per sub-query, merged into an ensemble, and filtered to only the documents attached to the current conversation.
- **Reranking**: results are reranked with **Cohere's** cross-encoder for relevance before being passed to generation.
- **Deduplication**: near-identical chunks (e.g. the same figure surfaced by two overlapping sub-queries) are collapsed before generation.

**4. Generation** (`finance_rag.generation`)
- The standalone question is first rewritten from conversation history (so "what about last quarter?" becomes a fully self-contained query), with company-synonym normalization (Google ↔ Alphabet, Meta ↔ Facebook, etc.).
- Retrieved table-row chunks are hydrated back to their full parent table so the model reasons over complete context, not a single row.
- **Gemini** generates the answer with a prompt that explicitly forbids outside knowledge, requires inline `[n]` citations, and — for multi-document questions — enforces per-company fiscal-calendar awareness so figures from different reporting periods are never silently conflated.
- Citation markers are parsed out of the answer and resolved back to real source metadata (filename, page, section) for display.

**5. Guardrails** (`finance_rag.guardrails`)
Every question passes through PII detection (blocks emails, phone numbers, SSNs, API keys, credit card numbers before they reach any model) and an LLM-based classifier that flags jailbreak attempts and off-topic questions, while still handling plain greetings gracefully.

**6. Caching** (`finance_rag.caching`)
A per-conversation semantic cache checks incoming questions against previously answered ones by embedding similarity — a near-duplicate question returns the cached answer instantly instead of re-running the full pipeline.

---

## Key design decisions

| Decision | Why |
|---|---|
| **Row-level table chunking (parent-child)** | Whole-table chunks made specific line items (e.g. one debt tranche) compete for retrieval against the entire table's text and consistently lost to unrelated but more "semantically dense" chunks. Splitting to one row per chunk, then hydrating back to the full table at generation time, fixed this without losing table-level context in the final answer. |
| **Hybrid BM25 + vector retrieval, not vector-only** | Pure vector search under-retrieves on queries with exact tickers, dollar figures, or defined terms that keyword matching handles trivially. |
| **Cloud embeddings/reranker (Jina, Cohere) over local HF models** | Local CPU embedding took 6+ minutes for a single filing — a non-starter for a responsive chat UX. Moving to hosted APIs cut that to seconds, at the cost of a network dependency. |
| **Two separate FastAPI services instead of one** | Keeps the RAG pipeline completely stateless and swappable — it has no idea what a "user" or "conversation" is, it just answers questions given documents and history. All persistence, auth, and multi-tenancy logic lives in `web/server`. |
| **Qdrant payload filtering by `document_id`** | Every user's documents live in the same Qdrant collection, isolated by a filtered payload index rather than one collection per user — simpler ops, same isolation guarantee. |
| **Query decomposition** | Multi-part questions ("compare X and Y's revenue") were consistently under-served by a single retrieval pass. Breaking them into independent sub-queries, each retrieved separately, closed that gap — with explicit rules to prevent one company's fiscal dates leaking into another's sub-query. |
| **Semantic cache, not exact-match cache** | Users rarely phrase the same question identically twice ("what's the revenue" vs "revenue this quarter?") — embedding-similarity matching catches near-duplicates that string matching would miss. |

---

## Evaluation

Retrieval and generation quality were measured by the original FinSage project with **[RAGAS](https://github.com/explodinggashboard/ragas)** against a hand-built evaluation set of financial questions (including intentionally unanswerable ones, scored separately, since a correct "I don't know" otherwise drags down relevancy metrics unfairly).

> **Note:** the numbers below are from the pre-refactor pipeline (local embeddings/reranker, whole-table chunks, no query decomposition). The eval harness is being re-run against the current architecture (Jina embeddings, Cohere rerank, row-level table chunking, query decomposition) — updated numbers coming soon.

| Metric | Score (pre-refactor baseline) |
|---|---|
| Context Precision | 0.8348 |
| Context Recall | 0.9250 |
| Faithfulness | 0.9875 |
| Answer Relevancy | 0.7619 |

*(Reproduce or update with: `python evals/run_ragas.py --document-id <uuid>`, where `<uuid>` is an already-ingested document's id.)*

### Observability
Every pipeline stage (retrieval, rewrite, decomposition, generation, cache hits) is traced with **[LangSmith](https://smith.langchain.com/)** for latency and token-cost breakdowns, plus a lightweight local CSV logger as a no-API-access-needed fallback.


---

## Project structure

```
FiscalQuarry/
├── api/                      # Stateless RAG model service (FastAPI)
│   ├── main.py
│   └── schemas.py
├── src/finance_rag/
│   ├── ingestion/             # PDF parsing, semantic + table chunking
│   ├── indexing/              # Embeddings, Qdrant vector store
│   ├── retrieval/              # Hybrid search, reranking, decomposition, dedup
│   ├── generation/             # Answer generation, citations, query rewriting
│   ├── guardrails/             # PII detection, topic/jailbreak classification
│   ├── caching/                # Semantic response cache
│   ├── observability/          # Latency/token tracing
│   └── pipeline.py             # Top-level orchestration
├── web/
│   ├── client/                 # React + Vite frontend
│   └── server/                 # Stateful API: auth, conversations, documents (FastAPI + Postgres)
├── evals/                      # RAGAS evaluation harness + dataset
├── scripts/                    # CLI utilities for local ingestion/querying
└── data/uploads/                # Local document storage
```

---

## Getting started

FiscalQuarry runs locally as three processes plus two external services (PostgreSQL and Qdrant).

| Service | Folder | Default port |
|---|---|---|
| Frontend (React + Vite) | `web/client` | 3000 |
| Web backend (FastAPI: auth, conversations, documents) | `web/server` | 8000 |
| RAG model API (FastAPI) | `api` | 8001 |
| Qdrant | external | 6333 |

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL (local, or hosted such as Supabase)
- A [Qdrant](https://qdrant.tech/) instance: local Docker (`docker run -p 6333:6333 qdrant/qdrant`) or Qdrant Cloud
- API keys: Google Gemini, Jina AI, Cohere

### 1. Clone and configure
```bash
git clone https://github.com/vipinswarnkar/FiscalQuarry.git
cd FiscalQuarry
cp .env.example .env   # then fill in real values; .env is git-ignored
```

`.env.example` lists every variable the backend reads, with placeholders only:

| Variable | Used by | Purpose |
|---|---|---|
| `DATABASE_URL` | web/server | PostgreSQL connection string |
| `JWT_SECRET` | web/server | Secret for signing login tokens |
| `QDRANT_URL`, `QDRANT_API_KEY` | RAG pipeline | Vector store (for local Docker, `http://localhost:6333` and an empty key) |
| `GOOGLE_API_KEY` (`GOOGLE_API_KEY_FALLBACK` optional) | RAG pipeline, evals | Gemini generation |
| `JINA_API_KEY` | RAG pipeline | Embeddings |
| `COHERE_API_KEY` | RAG pipeline | Reranking |
| `LANGCHAIN_TRACING_V2`, `LANGCHAIN_PROJECT`, `LANGCHAIN_API_KEY` | optional | LangSmith tracing |
| `UPLOAD_ROOT`, `CACHE_ROOT` | optional | Override local storage folders |

Secrets stay in the backend. The frontend reads only `VITE_API_BASE_URL` (optional, defaults to `http://127.0.0.1:8000`), which is not a secret.

### 2. Backend: RAG model API (`api/`)
```bash
cd api
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```

### 3. Backend: web server (`web/server/`)
```bash
cd web/server
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Frontend (`web/client/`)
```bash
cd web/client
npm install
npm run dev      # Live Mode at http://localhost:3000 (needs both backends running)
npm run build    # production build into web/client/dist
```

Open http://localhost:3000, create an account, upload a filing, and start asking questions.

---

## Frontend

The interface was redesigned for FiscalQuarry as a single dark theme:

- **Design tokens** in `web/client/src/styles/tokens.css` (colors, type, radius) drive Tailwind utilities; brand values for scripts live in `web/client/src/config/brand.js`.
- **Branding**: SVG logo mark (terraced quarry layers around a gold core), wordmark and favicon in `web/client/src/assets/branding/` and `web/client/public/favicon.svg`.
- **React Bits components** in `web/client/src/components/reactbits/`: MetaBalls and Crosshair (landing hero), StarBorder (primary calls to action), PixelCard (hero information cards), SpotlightCard (capabilities and document cards), FlexCarousel (use-case showcase, with local SVG illustrations and a static fallback when WebGL is unavailable) and SignalOrb (assistant idle/thinking states, tied to real request state).
- **Routes** (hash-based): `#/` landing, `#/signin`, `#/signup`, `#/app` workspace, `#/demo` interactive demo.
- Effects respect `prefers-reduced-motion`, pause off-screen, and heavy WebGL effects are skipped on small screens. The landing carousel and the workspace are split into separate bundles.

---

## Demo Mode vs Live Mode

| | Demo Mode | Live Mode |
|---|---|---|
| Switch | `VITE_DEMO_MODE=true` | `VITE_DEMO_MODE` unset or `false` |
| Backend, database, vector store | None | `web/server`, `api`, PostgreSQL, Qdrant |
| Sign-in | Not needed | Email + password (JWT) |
| Documents | One preloaded: TCS Q1 FY 2026–27 Fact Sheet (24 pages) | Any PDFs you upload |
| Answers | Prepared samples for a curated question set, matched by keywords and follow-up context | Generated live by the RAG pipeline for any question |
| Citations | Hand-checked page references that open the official PDF at that page | Resolved from retrieved chunks (file, page, section) |
| History | Saved in your browser (`localStorage`), with reset | Saved in PostgreSQL per user |
| Hosting | Free static hosting (Vercel) | Self-hosted |

In Demo Mode the app never calls `localhost`, FastAPI, Supabase, Qdrant or any AI provider; auth checks and status polling never start. The "Explore Interactive Demo" button also opens the demo from a Live Mode build. Demo code lives in `web/client/src/demo/` (see its README for how to update the dataset or swap in recorded pipeline outputs).

Every figure in the demo answers was checked against the official [TCS Q1 FY 2026-27 Fact Sheet](https://www.tcs.com/content/dam/tcs/investor-relations/financial-statements/2026-27/q1/Presentations/Q1%202026-27%20Fact%20Sheet.pdf). Answers are labelled as prepared samples until real recordings from the live pipeline replace them.

### Run Demo Mode locally
```bash
cd web/client
npm install
VITE_DEMO_MODE=true npm run dev        # http://localhost:3000, no backend needed
# or a production build:
VITE_DEMO_MODE=true npm run build && npx vite preview
```

### Deploy the demo to Vercel
1. Push the repository to GitHub, then in Vercel choose **Add New → Project** and import it.
2. Set **Root Directory** to `web/client`.
3. Framework preset **Vite**; build command `npm run build`; output directory `dist` (also set in `web/client/vercel.json`).
4. Under **Environment Variables** add `VITE_DEMO_MODE` = `true`. Add nothing else: no API keys are needed or wanted.
5. Deploy. `vercel.json` rewrites unknown paths to `index.html`, so refreshing any route works.
6. Paste the deployment URL into the "Try it" section above.

Frontend variables are documented in `web/client/.env.example`.

---

## Screenshots

| Landing page | Demo answer with citations |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Demo answer with citations](docs/screenshots/demo-answer-citations.png) |
| **Document preview** | **Pipeline explainer** |
| ![Document preview](docs/screenshots/demo-document-preview.png) | ![Architecture](docs/screenshots/demo-architecture.png) |

![Mobile](docs/screenshots/demo-mobile.png)

---

## Known limitations

- **Local-first**: designed and tested for localhost use; not currently deployed. Uploaded PDFs and cached parses are stored on local disk, so a cloud deployment would need object storage (S3/Supabase Storage) first.
- No automated test suite yet. Correctness has been validated through the RAGAS eval set and manual testing.
- Single-LLM generation path (Gemini) with no automatic failover if the provider is unavailable.
- The API returns file, page, section and chunk type for each citation, but not the excerpt text or retrieval scores, so the interface does not show them.
- Retrying a failed document means uploading the same PDF again (the backend matches it by content hash and re-runs ingestion).
- If a question fails after the backend has saved it (for example, the model API is down), choosing "Try again" sends it again, so the saved history can contain the question twice.
- The demo video linked above was recorded before the rebrand and still shows the FinSage name.

---

## Future scope

### 1. Agentic tool use for financial analysis

Right now the pipeline is a fixed sequence: decompose → retrieve → rerank → generate. The planned evolution is to let the model *choose* which tools to invoke per question, similar to how a human analyst would work:

- **Cross-document / cross-period calculation tools** — actual arithmetic (YoY growth, margin deltas, ratio calculations) computed in code rather than left to the LLM, which the generation prompt currently explicitly forbids ("do not perform arithmetic") specifically because LLM-computed math on financial figures isn't reliable.
- **Live market data tools** — current stock price, market cap, or analyst estimates via a market-data API, so questions aren't limited to what's inside the uploaded filing.
- **Web/news search tool** — for questions that need context beyond the filing itself (recent events, competitor moves, macro conditions).
- **Structured data extraction tool** — pull a specific line item straight out of a table into a typed value (not prose) for downstream calculation or charting, rather than relying on the LLM to read it off a hydrated table each time.
- **Chart/visualization generation** — given the extracted data, produce a trend chart or comparison table as part of the answer.
- **A planning/routing layer** — decide per-question whether retrieval alone suffices, or whether a calculation, external lookup, or chart is actually needed, instead of always running the same fixed pipeline.

This turns FiscalQuarry from "ask questions about a document" into "delegate an analysis task," which is closer to what a financial analyst actually needs.

### 2. Deployment with CI/CD

FiscalQuarry has been built and validated locally throughout. Making it deployable means:

- **CI/CD pipeline** — on every push/PR, automatically lint and build both FastAPI services and the frontend, run the RAGAS eval set against a small fixed corpus as a regression check on retrieval/generation quality, and on merge to main, automatically deploy the model API, web server, and frontend as separate services (matching the current architecture split).
- **Containerization** — Dockerize both FastAPI services and the frontend build for consistent environments between local dev and production.
- **Object storage for uploads** — move uploaded PDFs and cached parses off local disk to S3/Supabase Storage, since local disk paths won't persist reliably on ephemeral hosting (Render, Fly.io, etc.) — a gap already flagged as a known limitation.

---

## Tech stack

**Frontend:** React · Vite · Tailwind CSS · React Bits · lucide-react · react-markdown (+ GFM tables) · ogl
**Hosting (demo):** Vercel
**Backend:** FastAPI · SQLAlchemy · PostgreSQL · PyJWT · bcrypt
**Retrieval/Generation:** LangChain · Qdrant · Jina Embeddings · BM25 · Cohere Rerank · Google Gemini · docling
**Evaluation/Observability:** RAGAS · LangSmith

---

## Attribution

FiscalQuarry is built on **[FinSage](https://github.com/adityavidiyala/FinSage)**, created by **Aditya Vidiyala** and released under the MIT License. The RAG pipeline (`src/finance_rag`), both FastAPI services, the evaluation harness and the evaluation results above come from that project. The FiscalQuarry rebrand and frontend redesign were added on top. The original copyright notice is kept in [LICENSE](./LICENSE).

Some internal identifiers keep their original names on purpose so existing data and integrations keep working: the Python package `finance_rag`, the Qdrant collection name, the cache folder name, and the default LangSmith project name (`finsage-rag`, overridable with `LANGCHAIN_PROJECT`).

## License

MIT. See [LICENSE](./LICENSE).
