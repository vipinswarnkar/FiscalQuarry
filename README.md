<p align="center">
  <img src="web/client/src/assets/branding/fiscalquarry-wordmark.svg" alt="FiscalQuarry" width="280" />
</p>

<h1 align="center">FiscalQuarry</h1>

<p align="center"><strong>Unearth Financial Intelligence.</strong><br/>
An advanced RAG platform for asking questions of financial documents and getting cited, source-backed answers.</p>

<p align="center">
  <a href="https://github.com/user-attachments/assets/4a1bb373-0e71-49a4-a3ab-8565840488cc">Video demo</a> ·
  <a href="#demo-mode-vs-live-mode">Interactive demo</a> ·
  <a href="https://github.com/vipinswarnkar/FiscalQuarry">GitHub repository</a>
</p>

---

## Contents

1. [Overview](#overview)
2. [Demo and links](#demo-and-links)
3. [Problem](#problem)
4. [Solution](#solution)
5. [Key features](#key-features)
6. [System architecture](#system-architecture)
7. [Ingestion pipeline](#ingestion-pipeline)
8. [Query pipeline](#query-pipeline)
9. [Advanced RAG techniques](#advanced-rag-techniques)
10. [Design decisions](#design-decisions)
11. [Tech stack](#tech-stack)
12. [API reference](#api-reference)
13. [Directory structure](#directory-structure)
14. [Local installation](#local-installation)
15. [Environment variables](#environment-variables)
16. [Demo Mode vs Live Mode](#demo-mode-vs-live-mode)
17. [Evaluation and testing](#evaluation-and-testing)
18. [Observability](#observability)
19. [Security](#security)
20. [Deployment architecture](#deployment-architecture)
21. [Limitations](#limitations)
22. [Future scope](#future-scope)
23. [Contributing](#contributing)
24. [License](#license)

---

## Overview

FiscalQuarry turns annual reports, quarterly filings, fact sheets and other financial PDFs into a searchable knowledge base. You upload a document, attach it to an analysis, and ask questions in plain English, such as "What was operating margin this quarter?" or "Which risks does the report highlight?". Answers are generated only from the attached documents and carry inline `[n]` citations that resolve to the file, page and section they came from.

The system has three parts:

- **Frontend** (`web/client`): React + Vite single-page app with a landing page, sign-in, a research workspace and a backend-free interactive demo.
- **Web backend** (`web/server`, port 8000): FastAPI service that owns users, conversations, messages and document metadata in PostgreSQL, and runs document ingestion in the background.
- **RAG API** (`api`, port 8001): FastAPI service that wraps the retrieval and generation pipeline in `src/finance_rag`.

## Demo and links

| | |
|---|---|
| Video of the full pipeline | [Watch the video demo](https://github.com/user-attachments/assets/4a1bb373-0e71-49a4-a3ab-8565840488cc) |
| Interactive demo | Frontend-only build (`VITE_DEMO_MODE=true`), ready for Vercel. The public URL will be added here once it is deployed. |
| Source code | [github.com/vipinswarnkar/FiscalQuarry](https://github.com/vipinswarnkar/FiscalQuarry) |

The full Live Mode needs two Python services, PostgreSQL, Qdrant and paid model APIs, so it is not hosted publicly to keep running costs at zero. The interactive demo uses prepared answers about one real document and **does not perform live inference**. The video shows the real pipeline running end to end.

## Problem

Analysts, researchers and students spend a lot of time searching long annual reports and filings by hand. Keyword search ignores context and handles financial tables poorly. General-purpose chatbots can produce confident financial figures with no reliable link to a source document, which makes them hard to trust for this kind of work.

## Solution

FiscalQuarry answers only from the documents you provide and shows where each statement came from:

- Tables are split into row-level chunks for retrieval, then rebuilt into full tables before generation, so a single line item can be found without losing table context.
- Retrieval combines BM25 keyword search with dense vector search, then reranks the results with Cohere.
- Compound questions are decomposed into focused sub-queries that are retrieved separately.
- The model is instructed to cite `[n]` after each claim, and markers are resolved back to real chunk metadata.
- Guardrails screen each question for personal data, jailbreak attempts and off-topic requests before any retrieval runs.

## Key features

- Email and password accounts with JWT sessions; every conversation and document is scoped to its owner.
- PDF upload with SHA-256 deduplication per user, background ingestion, live status (`parsing`, `ready`, `failed`) and retry by re-uploading a failed file.
- Multi-document analyses: several filings can be attached to one conversation, and retrieval is filtered to those documents only.
- Follow-up questions are rewritten into standalone questions using recent history.
- Per-conversation semantic cache that returns earlier answers to near-duplicate questions.
- Answers rendered with Markdown tables, inline citation badges and a sources panel.
- Analyses can be searched, pinned, renamed and deleted.
- Interactive demo mode that runs entirely in the browser.
- LangSmith tracing plus a local CSV latency log for each pipeline stage.

## System architecture

```mermaid
flowchart LR
    user([User]) --> fe["Frontend<br/>React + Vite"]

    subgraph web["Web backend :8000 (FastAPI)"]
        auth["JWT auth<br/>bcrypt hashes"]
        conv["Conversations<br/>and messages"]
        docs["Document upload<br/>SHA-256 dedup"]
        ingest["Background ingestion<br/>build_index"]
    end

    subgraph rag["RAG API :8001 (FastAPI)"]
        guard["Guardrails"]
        retr["Hybrid retrieval<br/>and rerank"]
        gen["Answer generation<br/>with citations"]
        scache["Semantic cache"]
    end

    fe -->|"HTTPS + Bearer JWT"| auth
    auth --> conv
    auth --> docs
    docs --> ingest
    conv -->|"POST /query<br/>document_ids + history"| guard
    guard --> scache
    scache --> retr
    retr --> gen

    conv --> pg[("PostgreSQL / Supabase<br/>users, conversations,<br/>messages, documents")]
    docs --> pdfs[("PDF storage<br/>UPLOAD_ROOT")]
    ingest --> cache[("Shared document cache<br/>CACHE_ROOT<br/>parsed.json, docs.json")]
    retr --> cache
    scache --> cache
    ingest --> qd[("Qdrant<br/>finance_rag_exp_2")]
    retr --> qd

    ingest --> jina["Jina Embeddings v3"]
    retr --> jina
    retr --> cohere["Cohere Rerank v3.5"]
    guard --> gemini["Google Gemini"]
    gen --> gemini
    rag -.->|traces| ls["LangSmith (optional)"]
```

The RAG API does not store users or conversations, but it is **not fully stateless**. It reads each document's chunk file (`docs.json`) from the shared cache to build the BM25 index, and it reads and writes a semantic cache file per conversation. The web backend writes those document files during ingestion. Both services must therefore see the same `CACHE_ROOT`, either by running on the same machine (the default resolves to `<repo>/cache`) or by sharing a persistent volume.

## Ingestion pipeline

Ingestion runs inside the web backend as a FastAPI background task after `POST /documents`.

```mermaid
flowchart TD
    up["POST /documents<br/>PDF upload"] --> hash["SHA-256 hash of file bytes"]
    hash --> exists{"Same hash already<br/>uploaded by this user?"}
    exists -->|"Yes, status ready or parsing"| ret["Return existing document"]
    exists -->|"Yes, status failed"| retry["Rewrite PDF, set status parsing,<br/>re-run ingestion"]
    exists -->|No| save["Save PDF to UPLOAD_ROOT<br/>insert row, status parsing"]
    save --> bg["Background task: build_index"]
    retry --> bg
    bg --> cached{"parsed.json exists<br/>in CACHE_ROOT/doc_id?"}
    cached -->|Yes| load["Load cached Docling document"]
    cached -->|No| docling["Docling PDF parse, OCR off<br/>save parsed.json"]
    load --> chunk["Heading-aware, token-bounded chunking<br/>max 450 tokens, 50 overlap"]
    docling --> chunk
    chunk --> tables["Tables: one chunk per row<br/>full table kept in metadata"]
    tables --> lc["LangChain documents<br/>stamped with document_id"]
    lc --> embed["Jina Embeddings v3"]
    embed --> upsert["Upsert to Qdrant collection"]
    lc --> docsjson["Save docs.json for BM25"]
    upsert --> ok{"Succeeded?"}
    docsjson --> ok
    ok -->|Yes| ready["status = ready"]
    ok -->|No| failed["status = failed<br/>user can re-upload to retry"]
```

Notes:

- Docling parses are cached per document, so a retry after a later-stage failure (for example a Qdrant timeout) skips the slow parse.
- The chunker counts tokens with the `BAAI/bge-base-en-v1.5` tokenizer. That model is only used for counting tokens; the active embedding model is Jina `jina-embeddings-v3`.
- An LLM table-summarisation step exists in the code but is currently commented out, so it is not part of ingestion.

## Query pipeline

`POST /conversations/{id}/messages` on the web backend checks that the conversation belongs to the user, rejects the request with HTTP 400 if any attached document is still parsing or has failed, stores the question, and forwards it to the RAG API with the ids of ready documents, up to three earlier question and answer pairs, `use_cache=true` and `use_decomposition=true`.

```mermaid
flowchart TD
    q["POST /query"] --> hasdocs{"Any document_ids?"}
    hasdocs -->|No| pii0{"PII found?"}
    pii0 -->|Yes| pii0r["Ask user to remove it"]
    pii0 -->|No| guide["Guide prompt to Gemini:<br/>greet, explain upload, refuse off-topic"]
    hasdocs -->|Yes| build["Build retriever for those documents<br/>404 if a docs.json is missing"]
    build --> pii{"PII found?<br/>email, phone, SSN,<br/>API key, card number"}
    pii -->|Yes| piir["Blocked: pii_detected"]
    pii -->|No| cls["LLM input classifier"]
    cls --> jb{"Jailbreak attempt?"}
    jb -->|Yes| jbr["Blocked: jailbreak_attempt"]
    jb -->|No| greet{"Greeting?"}
    greet -->|Yes| greetr["Fixed greeting reply"]
    greet -->|No| topic{"On topic?"}
    topic -->|No| offr["Blocked: off_topic"]
    topic -->|Yes| hist{"History present?"}
    hist -->|Yes| rewrite["Rewrite as standalone question"]
    hist -->|No| cachechk
    rewrite --> cachechk{"Semantic cache hit?<br/>cosine >= 0.92"}
    cachechk -->|Yes| cacher["Return cached answer and citations"]
    cachechk -->|No| decomp["Decompose into sub-queries"]
    decomp --> hybrid["Per sub-query: BM25 + Qdrant vector<br/>weights 0.4 / 0.6, filtered by document_id"]
    hybrid --> rerank["Cohere rerank, top 25"]
    rerank --> dedup["Remove near-duplicate chunks"]
    dedup --> hydrate["Hydrate table rows to full tables<br/>number the sources"]
    hydrate --> llm["Gemini answer with [n] citations"]
    llm --> unans{"Sources cover the question?"}
    unans -->|No| says["Model states the documents<br/>do not contain the answer"]
    unans -->|Yes| cite["Resolve [n] markers to<br/>file, page, section"]
    says --> store["Store in semantic cache"]
    cite --> store
    store --> resp["answer + citations + usage"]
```

The unanswerable branch is enforced by the generation prompt ("If the sources do not contain the answer, say so explicitly rather than guessing"), not by a separate code path. The input classifier fails open: if its JSON output cannot be parsed, the question is treated as on topic.

## Advanced RAG techniques

| Technique | Where | What it does |
|---|---|---|
| Layout-aware parsing | `ingestion/parser.py` | Docling extracts headings, paragraphs and tables from the PDF; results are cached as JSON. |
| Heading-aware chunking | `ingestion/chunker.py` | Chunks follow section boundaries and stay within a token budget, with peer merging for short sections. |
| Row-level table chunking with hydration | `ingestion/tables.py`, `generation/answer.py` | Each table row becomes a chunk with its heading and column headers; the full table is restored before generation. |
| Hybrid retrieval | `retrieval/hybrid.py` | BM25 (k=30) and Qdrant vector search (k=30) combined by an ensemble retriever. |
| Cross-encoder reranking | `retrieval/rerank.py` | Cohere `rerank-v3.5` keeps the 25 most relevant chunks. |
| Query decomposition | `retrieval/decompose.py` | An LLM splits compound or multi-company questions into focused sub-queries. |
| Conversational rewrite | `generation/rewrite.py` | Follow-ups become standalone questions, with company name and ticker normalisation. |
| Deduplication | `retrieval/dedup.py` | Near-identical chunks from overlapping sub-queries are collapsed (similarity threshold 0.85). |
| Document-scoped retrieval | `retrieval/hybrid.py` | Qdrant payload filter and BM25 corpus restricted to the conversation's documents. |
| Grounded generation with citations | `generation/answer.py` | The prompt forbids outside knowledge and requires `[n]` markers, which are resolved to chunk metadata. |
| Semantic cache | `caching/semantic_cache.py` | Embedding similarity over earlier questions in the same conversation. |
| Input guardrails | `guardrails/` | Regex PII detection and an LLM classifier for greetings, topic and jailbreak attempts. |

## Design decisions

| Decision | Reason |
|---|---|
| Row-level table chunks, hydrated at generation | Whole-table chunks made single line items compete with the entire table's text and often lost to unrelated chunks. Rows retrieve precisely; hydration restores context. |
| Hybrid BM25 + vector retrieval | Vector search alone misses exact tickers, figures and defined terms that keyword search catches. |
| Hosted embeddings and reranker | Local CPU embedding took several minutes per filing. Jina and Cohere APIs bring this down to seconds, at the cost of a network dependency. |
| Two FastAPI services | Keeps auth, persistence and multi-tenancy in the web backend and the RAG pipeline separately deployable. The RAG API still relies on the shared document and semantic caches. |
| One Qdrant collection filtered by `document_id` | Simpler operations than one collection per user, with isolation enforced by a payload filter. |
| Semantic rather than exact-match cache | Users rarely repeat a question word for word. |
| Background ingestion with explicit status | Parsing is slow; the UI polls status instead of blocking the upload request. |

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS v4, React Bits components, ogl, lucide-react, react-markdown with GFM |
| Web backend | FastAPI, SQLAlchemy, PostgreSQL (local or Supabase), PyJWT, bcrypt, Requests |
| RAG API and pipeline | FastAPI, LangChain, Docling, Qdrant, rank_bm25, Jina Embeddings v3, Cohere Rerank v3.5, Google Gemini (`gemini-3.1-flash-lite`) |
| Evaluation and observability | RAGAS, LangSmith, local CSV latency log |
| Demo hosting | Vercel (static build) |

## API reference

### Web backend (port 8000)

All endpoints except `/signup` and `/login` need an `Authorization: Bearer <token>` header and only return data owned by the current user.

| Method | Path | Description |
|---|---|---|
| POST | `/signup` | Create an account (JSON: email, password). |
| POST | `/login` | OAuth2 password form; returns a JWT valid for 7 days. |
| GET | `/me` | Current user. |
| POST | `/conversations` | Create a conversation. |
| GET | `/conversations` | List the user's conversations. |
| GET | `/conversations/{id}` | One conversation with its documents. |
| PATCH | `/conversations/{id}` | Rename or pin. |
| DELETE | `/conversations/{id}` | Delete a conversation. |
| POST | `/conversations/{id}/messages` | Send a question; returns the assistant message with citations. |
| GET | `/conversations/{id}/messages` | Message history. |
| POST | `/documents` | Upload a PDF (multipart); starts background ingestion. |
| GET | `/documents` | List the user's documents and their status. |
| GET | `/documents/{id}` | One document's status. |
| POST | `/conversations/{id}/documents` | Attach a document to a conversation. |

### RAG API (port 8001)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Returns `{"status": "ok", "retriever_ready": true}` when the process is up. |
| POST | `/query` | Runs the pipeline. |

`POST /query` request:

```json
{
  "question": "What was revenue growth this quarter?",
  "document_ids": ["<document uuid>"],
  "conversation_id": "<conversation uuid>",
  "history": [{"question": "...", "answer": "..."}],
  "use_cache": true,
  "use_decomposition": false
}
```

Response:

```json
{
  "answer": "Revenue grew ... [1]",
  "citations": [
    {"marker": 1, "chunk_id": "...", "source_filename": "...", "page_number": 4,
     "section": "...", "doc_type": "...", "chunk_kind": "table_row"}
  ],
  "usage": {}
}
```

Errors: 404 when a requested document has not been indexed, 500 when generation fails. FastAPI also serves interactive docs at `/docs` on both services.

## Directory structure

```
FiscalQuarry/
├── api/                        RAG API (FastAPI)
│   ├── main.py                 /health and /query
│   ├── schemas.py              Request and response models
│   └── requirements.txt
├── src/finance_rag/            RAG pipeline package
│   ├── ingestion/              Docling parsing, chunking, table rows
│   ├── indexing/               Jina embeddings, Qdrant, LangChain documents
│   ├── retrieval/              Hybrid search, rerank, decomposition, dedup
│   ├── generation/             LLM client, answer and citations, rewrite
│   ├── guardrails/             PII check, input classifier
│   ├── caching/                Semantic cache
│   ├── observability/          Stage timing and CSV log
│   ├── config.py               Paths, model names, retrieval settings
│   └── pipeline.py             build_index, build_retriever, answer_query
├── web/
│   ├── server/                 Web backend (FastAPI, SQLAlchemy)
│   │   ├── main.py             Routes, ingestion task, call to the RAG API
│   │   ├── auth.py             bcrypt and JWT
│   │   ├── models.py, schemas.py, database.py
│   │   ├── migrate.py          Adds the pinned column to older databases
│   │   └── requirements.txt
│   └── client/                 React + Vite frontend
│       ├── src/pages/          Landing, auth, workspace
│       ├── src/components/     UI, chat, documents, layout, React Bits
│       ├── src/demo/           Interactive demo dataset and logic
│       └── vercel.json
├── evals/                      RAGAS harness and question set
├── scripts/                    Older CLI helpers (see Limitations)
├── docs/                       Screenshots and trace image
├── requirements.txt            Pipeline dependencies
├── .env.example                Backend environment template
└── LICENSE
```

## Local installation

### Prerequisites

- Python 3.11 or newer
- Node.js 18 or newer
- PostgreSQL, local or hosted (for example Supabase)
- Qdrant, local or Qdrant Cloud
- API keys for Google Gemini, Jina AI and Cohere

Use **one** virtual environment for both backends. The web backend imports the pipeline package to run ingestion, so it needs the pipeline dependencies as well as its own.

### 1. Clone and create the environment

Linux / macOS:

```bash
git clone https://github.com/vipinswarnkar/FiscalQuarry.git
cd FiscalQuarry
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r api/requirements.txt -r web/server/requirements.txt
cp .env.example .env
```

Windows (Command Prompt):

```bat
git clone https://github.com/vipinswarnkar/FiscalQuarry.git
cd FiscalQuarry
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt -r api\requirements.txt -r web\server\requirements.txt
copy .env.example .env
```

Then edit `.env` and fill in real values (see [Environment variables](#environment-variables)). `.env` is git-ignored.

### 2. Database

Create an empty PostgreSQL database and set `DATABASE_URL`. For Supabase, use the connection string from the project's database settings. Tables are created automatically when the web backend starts. For a database created by an older version, run `python migrate.py` once from `web/server`.

### 3. Qdrant

Pick one:

- **Docker:** `docker run -p 6333:6333 -v qdrant_storage:/qdrant/storage qdrant/qdrant`, then `QDRANT_URL=http://localhost:6333` and an empty `QDRANT_API_KEY`.
- **Qdrant Cloud:** create a cluster and set `QDRANT_URL` and `QDRANT_API_KEY` from its dashboard.
- **Standalone on Windows:** download the Windows build from the [Qdrant releases page](https://github.com/qdrant/qdrant/releases), run `qdrant.exe`, and use `http://localhost:6333`.

Keep the Qdrant server version close to the installed `qdrant-client` version; the client warns when they are too far apart.

### 4. Start the services

Run each in its own terminal with the virtual environment active.

RAG API, from the repository root:

```bash
python -m uvicorn api.main:app --port 8001
```

Web backend, from `web/server`:

```bash
cd web/server
python -m uvicorn main:app --port 8000
```

Frontend, from `web/client`:

```bash
cd web/client
npm install
npm run dev
```

Open http://localhost:3000, create an account, upload a PDF, wait for it to show as ready, attach it to an analysis and ask a question.

Both backends resolve upload and cache folders relative to the repository root, so running them from this checkout on one machine gives them the same document cache automatically. If you run them on different machines or containers, point `UPLOAD_ROOT` and `CACHE_ROOT` at shared persistent storage.

## Environment variables

Backend variables go in `.env` at the repository root (template: `.env.example`). Frontend variables go in `web/client/.env.local` (template: `web/client/.env.example`). The values below are placeholders.

| Variable | Purpose | Required | Safe example |
|---|---|---|---|
| `DATABASE_URL` | PostgreSQL connection for the web backend | Yes | `postgresql://USER:PASSWORD@HOST:5432/DBNAME` |
| `JWT_SECRET` | Signs login tokens. The code falls back to a development key if unset, so always set it. | Yes | `replace-with-a-long-random-string` |
| `QDRANT_URL` | Qdrant endpoint | Yes | `http://localhost:6333` |
| `QDRANT_API_KEY` | Qdrant Cloud key; empty for local Qdrant | Cloud only | `your-qdrant-api-key` |
| `GOOGLE_API_KEY` | Gemini for classification, rewrite, decomposition and answers | Yes | `your-gemini-api-key` |
| `GOOGLE_API_KEY_FALLBACK` | Secondary Gemini key used by the evaluation script | No | `your-second-gemini-key` |
| `JINA_API_KEY` | Jina embeddings for indexing, retrieval and the semantic cache | Yes | `your-jina-api-key` |
| `COHERE_API_KEY` | Cohere reranking | Yes | `your-cohere-api-key` |
| `RAG_API_URL` | Not read by the code yet. The web backend currently calls `http://127.0.0.1:8001/query`; making this configurable is listed under future work. | No | `http://127.0.0.1:8001` |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins for the **RAG API** only. The web backend's CORS list (localhost and 127.0.0.1 on ports 5173 and 3000) is set in `web/server/main.py`. | No | `http://localhost:3000,http://localhost:8000` |
| `UPLOAD_ROOT` | Folder for uploaded PDFs | No (default `<repo>/data/uploads`) | `/srv/fiscalquarry/uploads` |
| `CACHE_ROOT` | Folder for parsed documents, chunk files and semantic caches | No (default `<repo>/cache`) | `/srv/fiscalquarry/cache` |
| `LANGCHAIN_TRACING_V2` | Turns LangSmith tracing on | No | `false` |
| `LANGCHAIN_PROJECT` | LangSmith project name | No (default `fiscalquarry-rag`) | `fiscalquarry-rag` |
| `LANGCHAIN_API_KEY` | LangSmith key, read by the LangChain SDK | Only with tracing | `your-langsmith-api-key` |
| `VITE_API_BASE_URL` | Web backend URL used by the frontend | No (default `http://127.0.0.1:8000`) | `http://127.0.0.1:8000` |
| `VITE_DEMO_MODE` | `true` builds the frontend-only demo | No | `false` |

Vite exposes every `VITE_*` value to the browser, so never put secrets in frontend variables. Never commit `.env` files or real credentials.

## Demo Mode vs Live Mode

| | Demo Mode | Live Mode |
|---|---|---|
| Switch | `VITE_DEMO_MODE=true` | `VITE_DEMO_MODE` unset or `false` |
| Backends, database, vector store | None | Web backend, RAG API, PostgreSQL, Qdrant |
| Sign-in | Not needed | Email and password (JWT) |
| Documents | One preloaded: TCS Q1 FY 2026-27 Fact Sheet | Any PDFs you upload |
| Answers | Prepared answers for a curated question set, matched by keywords and follow-up context | Generated live by the RAG pipeline |
| Citations | Hand-checked page references that open the PDF at that page | Resolved from retrieved chunks |
| History | Browser `localStorage`, with reset | PostgreSQL, per user |
| Hosting | Static hosting such as Vercel | Self-hosted |

In Demo Mode the app makes no calls to the backends or any model provider. Demo code and data live in `web/client/src/demo/` (see its README to update the dataset). Every figure in the demo answers was checked against the official [TCS Q1 FY 2026-27 Fact Sheet](https://www.tcs.com/content/dam/tcs/investor-relations/financial-statements/2026-27/q1/Presentations/Q1%202026-27%20Fact%20Sheet.pdf).

Run the demo locally:

```bash
cd web/client
npm install
VITE_DEMO_MODE=true npm run dev
```

On Windows Command Prompt use `set VITE_DEMO_MODE=true` and then `npm run dev`.

Deploy the demo to Vercel: import the repository, set **Root Directory** to `web/client`, keep the Vite preset (`npm run build`, output `dist`), add `VITE_DEMO_MODE=true` as the only environment variable, and deploy. `web/client/vercel.json` rewrites all routes to `index.html`.

| Landing page | Demo answer with citations |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Demo answer with citations](docs/screenshots/demo-answer-citations.png) |
| **Document preview** | **Pipeline explainer** |
| ![Document preview](docs/screenshots/demo-document-preview.png) | ![Pipeline explainer](docs/screenshots/demo-architecture.png) |

## Evaluation and testing

### RAGAS baseline

`evals/run_ragas.py` scores retrieval and generation with [RAGAS](https://github.com/explodinggradients/ragas) against the question set in `evals/eval_dataset.json`, which includes intentionally unanswerable questions.

| Metric | Pre-refactor baseline |
|---|---|
| Context Precision | 0.8348 |
| Context Recall | 0.9250 |
| Faithfulness | 0.9875 |
| Answer Relevancy | 0.7619 |

These numbers are a historical baseline from an earlier version of the pipeline (local embeddings and reranker, whole-table chunks, no query decomposition). **They have not been re-measured for the current architecture** and should not be read as its performance.

To run the evaluation against an already ingested document:

```bash
python evals/run_ragas.py --document-id <document uuid>
python evals/run_ragas.py --document-id <document uuid> --limit 5   # quick smoke run
```

### Automated tests

There is no automated test suite yet. The frontend production build (`npm run build`) is the only automated check.

### Manual validation checklist

Use this list after changes to the pipeline or services:

1. Upload a PDF and confirm the status moves from `parsing` to `ready`.
2. Upload the same file again and confirm no duplicate document is created.
3. Ask a factual question and check that each `[n]` citation points to the right page.
4. Ask a follow-up ("what about last quarter?") and confirm it is answered in context.
5. Repeat a question in different words and check for a cache hit in the logs.
6. Ask something the document does not cover and confirm the answer says so.
7. Send an email address or a card number and confirm the PII block.
8. Ask an unrelated question and confirm the off-topic reply.
9. Sign in as a second user and confirm the first user's documents and conversations are not visible.

## Observability

- **LangSmith:** set `LANGCHAIN_TRACING_V2=true`, `LANGCHAIN_API_KEY` and optionally `LANGCHAIN_PROJECT` to trace retrieval, reranking, rewrite, decomposition and generation.
- **Local latency log:** each tracked stage (input guardrail, rewrite, cache hit, decomposition, retrieval, dedup, generation) is appended to `logs/latency.csv` with a timestamp and duration, without needing any external service.
- **Token usage:** the `/query` response includes a `usage` object from the generation call, which the web backend stores with each assistant message.

![LangSmith trace of a hybrid retrieval call](docs/assests/langsmith-trace.png)

## Security

- **Authentication:** passwords are hashed with bcrypt; sessions use HS256 JWTs that expire after 7 days. Set a strong `JWT_SECRET`, because the code falls back to a development key when it is missing.
- **Per-user access:** every conversation, message and document query in the web backend filters by the authenticated user's id.
- **Document-scoped retrieval:** the web backend sends only the ready documents attached to that conversation, and retrieval filters Qdrant and BM25 to those document ids.
- **PII detection:** regex checks for email addresses, phone numbers, SSNs, API keys and card numbers stop a question before it reaches any model.
- **Guardrails:** an LLM classifier rejects jailbreak attempts and off-topic questions. It is a best-effort filter and fails open on malformed output.
- **Secrets:** all keys come from environment variables; `.env` files are git-ignored and the frontend holds no secrets.
- **CORS:** the RAG API reads `ALLOWED_ORIGINS`; the web backend uses a fixed list of local development origins in code.

**Trust boundary.** The RAG API has no authentication of its own. It trusts the `document_ids` and `conversation_id` that the web backend sends, and the web backend is what checks ownership. The RAG API must therefore only be reachable from the web backend (localhost or a private network) and never exposed publicly.

These controls reduce risk but do not guarantee security. Review them, add rate limiting and HTTPS, and restrict network access before any public deployment.

## Deployment architecture

```mermaid
flowchart LR
    subgraph current["Current: Demo Mode"]
        v["Vercel static hosting<br/>web/client build<br/>VITE_DEMO_MODE=true"]
        b1([Browser]) --> v
        v --> data["Bundled demo dataset<br/>no backend calls"]
    end

    subgraph proposed["Proposed: Live Mode (not deployed)"]
        b2([Browser]) --> fe2["Static frontend<br/>Vercel"]
        fe2 -->|"HTTPS + JWT"| ws["Web backend container"]
        ws -->|"private network"| ra["RAG API container"]
        ws --> vol[("Shared persistent volume<br/>uploads + cache")]
        ra --> vol
        ws --> db[("Managed PostgreSQL<br/>e.g. Supabase")]
        ws --> qc[("Qdrant Cloud")]
        ra --> qc
        ra --> apis["Gemini, Jina, Cohere"]
    end
```

Only Demo Mode is set up for deployment today (`web/client/vercel.json`). The Live Mode layout above is a proposal: it has not been built or tested. Its main requirements are a persistent volume or object storage shared by both backends, a private link between them, enough memory and CPU for Docling, and a configurable RAG API URL.

## Limitations

- **Docling is CPU and memory heavy.** Large PDFs can take minutes to parse and use a lot of memory; OCR is disabled, so scanned PDFs without a text layer are not supported.
- **Provider dependency.** Answers need Gemini, Jina and Cohere to be reachable. There is no automatic failover to another provider, and free-tier rate limits can cause failures under load.
- **Persistent storage.** Uploaded PDFs, Docling parses, chunk files and semantic caches live on local disk. Ephemeral hosting would lose them.
- **No current evaluation run.** The RAGAS numbers are a pre-refactor baseline only.
- **No automated tests** for the backends or the pipeline.
- **Arithmetic.** The generation prompt tells the model not to do arithmetic, because LLM-computed financial figures are not reliable. Derived metrics (growth rates, ratios) are only as good as what the document states.
- **Local Qdrant compatibility.** A Qdrant server much older or newer than `qdrant-client` may reject requests.
- **Hardcoded service wiring.** The RAG API URL and the web backend's CORS origins are set in code.
- **Retry duplicates.** If the RAG API fails after the web backend has stored a question, retrying stores the question again.
- **Older CLI scripts.** `scripts/ingest.py` and `scripts/ask.py` predate per-document indexing and call `build_index()` and `build_retriever()` without the arguments those functions now require.
- **No production deployment** of Live Mode yet.

## Future scope

- **Agentic tools:** let the model choose tools per question, such as a calculator for growth and ratio arithmetic computed in code, structured line-item extraction, chart generation, market data and news search, with a routing step that decides when retrieval alone is enough.
- **Configurable service wiring:** read the RAG API URL and web backend CORS origins from the environment.
- **Deployment:** Dockerfiles for both backends, object storage for uploads and caches, and the proposed Live Mode deployment above.
- **CI/CD:** lint and build on every pull request, plus a small RAGAS regression run on a fixed corpus.
- **Re-run evaluation** on the current architecture and publish the results.
- **Automated tests** for auth, ownership checks, ingestion status and the query pipeline branches.
- **Provider failover** and request rate limiting.

## Contributing

Issues and pull requests are welcome.

1. Fork the repository and create a branch from `main`.
2. Keep changes focused, and update this README when behaviour or configuration changes.
3. Run `npm run build` in `web/client` and start both backends locally to check your change.
4. Never commit `.env` files, API keys, uploaded documents or local vector database data.
5. Open a pull request that describes what changed and how you tested it.

## License

Released under the MIT License. See [LICENSE](./LICENSE).
