// Landing page copy. Every capability and technology listed here was checked
// against the code in src/finance_rag, api/ and web/ before being included.
import {
  AlertTriangle, BookOpenText, Lightbulb, Layers, FileText, Combine, Table2, MessagesSquare,
  Quote, History, ArrowUpDown, DatabaseZap, Upload, ScanText, Scissors, Binary, Split, Search,
  ListFilter, Sparkles, BadgeCheck,
} from "lucide-react";

import annual from "../../assets/illustrations/annual-report-analysis.svg";
import statement from "../../assets/illustrations/financial-statement-intelligence.svg";
import earnings from "../../assets/illustrations/earnings-report-research.svg";
import metrics from "../../assets/illustrations/financial-metric-extraction.svg";
import qa from "../../assets/illustrations/source-backed-answers.svg";
import tables from "../../assets/illustrations/financial-table-understanding.svg";

export const NAV_LINKS = [
  { id: "overview", label: "Overview" },
  { id: "capabilities", label: "Capabilities" },
  { id: "how-it-works", label: "How It Works" },
  { id: "technology", label: "Technology" },
];

export const HERO_CARDS = [
  {
    key: "problem",
    icon: AlertTriangle,
    title: "Problem Statement",
    short: "Critical numbers are buried in hundreds of pages of filings.",
    full: "Analysts, researchers and students spend hours manually searching annual reports, quarterly filings and earnings material. Keyword search misses context and table structure, and generic chatbots can return financial figures with no reliable reference to where they came from.",
  },
  {
    key: "product",
    icon: BookOpenText,
    title: "Product Description",
    short: "A research workspace for your own financial documents.",
    full: "FiscalQuarry lets you upload financial PDFs, attach them to an analysis and ask questions in plain English. Answers are grounded in the uploaded documents and every claim carries a numbered citation back to its source chunk.",
  },
  {
    key: "solution",
    icon: Lightbulb,
    title: "Proposed Solution",
    short: "Document-grounded retrieval, then cited generation.",
    full: "Documents are parsed with table awareness, chunked and indexed in a vector store. Questions are rewritten for context, decomposed when compound, answered from hybrid BM25 + vector retrieval with Cohere reranking, and returned with inline [n] citations that map to the source file, page and section.",
  },
  {
    key: "stack",
    icon: Layers,
    title: "Technology Stack",
    short: "React, FastAPI, LangChain, Gemini, Qdrant.",
    full: "React + Vite frontend; two FastAPI services (web backend with SQLAlchemy/PostgreSQL and JWT auth, and a stateless RAG API); Docling parsing; Jina embeddings; Qdrant vector store; BM25 hybrid retrieval; Cohere rerank; Google Gemini for generation; LangSmith tracing and RAGAS evaluation.",
  },
];

export const CAPABILITIES = [
  { icon: FileText, title: "Intelligent Document Processing", text: "Upload financial PDFs. Docling parses text and tables, and each table is split into row-level chunks that keep a link to the full table." },
  { icon: Combine, title: "Advanced Hybrid Retrieval", text: "Semantic vector search in Qdrant combined with BM25 keyword search through a weighted ensemble retriever." },
  { icon: Table2, title: "Financial Table Intelligence", text: "Table-row chunks are hydrated back to their full parent table at answer time, so figures are read from the structure they live in." },
  { icon: MessagesSquare, title: "Contextual Financial Research", text: "Ask natural-language questions about the documents attached to an analysis. Compound questions are decomposed into sub-queries." },
  { icon: Quote, title: "Source-Backed Answers", text: "Answers carry inline [n] markers. Each resolves to the source file, page number, section and chunk type it came from." },
  { icon: History, title: "Multi-Turn Conversations", text: "Recent turns are sent with each question and follow-ups are rewritten into standalone queries before retrieval." },
  { icon: ArrowUpDown, title: "Intelligent Reranking", text: "Retrieved candidates are reranked with Cohere rerank-v3.5 and de-duplicated before they reach the model." },
  { icon: DatabaseZap, title: "Semantic Caching", text: "Semantically similar repeat questions can be served from an embedding-based cache instead of re-running the full pipeline." },
];

export const SHOWCASE = [
  { src: annual, title: "Annual Report Analysis", alt: "Illustration of an annual report with a highlighted passage linked to a key finding", desc: "Ask about strategy, segment performance or management commentary across a long annual report, and get an answer that points to the passages it used." },
  { src: statement, title: "Financial Statement Intelligence", alt: "Illustration of an income statement table with the operating income row highlighted", desc: "Query line items from income statements, balance sheets and cash-flow statements. Table chunks are retrieved with their full table so rows and periods stay aligned." },
  { src: earnings, title: "Earnings Report Research", alt: "Illustration of an earnings transcript with highlighted remarks feeding guidance and risk notes", desc: "Research quarterly reports and earnings material for guidance, drivers and risks without reading every page." },
  { src: metrics, title: "Financial Metric Extraction", alt: "Illustration of a document passage feeding four metric tiles", desc: "Pull specific figures such as revenue, margins or net income out of a filing, each with the citation it was read from. Figures are reported as written; the model is instructed not to compute new ones." },
  { src: qa, title: "Source-Backed Question Answering", alt: "Illustration of a question, an answer with numbered citation badges and the source cards they map to", desc: "Every answer is grounded in your uploaded documents. Numbered citation badges map to the source file, page and section." },
  { src: tables, title: "Financial Table Understanding", alt: "Illustration of a financial table with one cell located by its row and column", desc: "Docling extracts tables with their structure. Rows are indexed individually for retrieval and re-hydrated into the full table when the answer is generated." },
];

export const PIPELINE = [
  { n: "01", icon: Upload, title: "Financial Document Upload", tag: "PDF · SHA-256 de-dup" },
  { n: "02", icon: ScanText, title: "Document Parsing and Table Extraction", tag: "Docling" },
  { n: "03", icon: Scissors, title: "Intelligent Chunking", tag: "Section-aware, token-bounded" },
  { n: "04", icon: Binary, title: "Embedding and Vector Indexing", tag: "Jina v3 · Qdrant" },
  { n: "05", icon: Split, title: "Query Understanding and Decomposition", tag: "Rewrite · sub-queries" },
  { n: "06", icon: Search, title: "Hybrid Retrieval", tag: "BM25 + vector" },
  { n: "07", icon: ListFilter, title: "Reranking and Context Selection", tag: "Cohere rerank · de-dup" },
  { n: "08", icon: Sparkles, title: "LLM Answer Generation", tag: "Google Gemini" },
  { n: "09", icon: BadgeCheck, title: "Source Citation and Response", tag: "[n] → file · page · section" },
];

export const TECH = [
  { group: "Frontend", items: [["React 18", "UI"], ["Vite", "Build tooling"], ["Tailwind CSS", "Styling"], ["React Bits", "Interactive components"]] },
  { group: "Backend", items: [["Python", "Services"], ["FastAPI", "Web backend + RAG API"], ["SQLAlchemy", "ORM"], ["JWT + bcrypt", "Authentication"]] },
  { group: "AI and Retrieval", items: [["LangChain", "Orchestration"], ["Google Gemini", "Generation"], ["Jina embeddings v3", "Embeddings"], ["BM25 + vector", "Hybrid retrieval"], ["Cohere rerank-v3.5", "Reranking"], ["Docling", "PDF + table parsing"]] },
  { group: "Storage", items: [["PostgreSQL", "Users, chats, documents (Supabase-compatible)"], ["Qdrant", "Vector store"]] },
  { group: "Quality and Safety", items: [["Semantic caching", "Repeat-question cache"], ["Input guardrails", "Off-topic and jailbreak screening"], ["PII detection", "Regex screening of questions"], ["RAGAS", "RAG evaluation"], ["LangSmith", "Tracing and latency"]] },
];
