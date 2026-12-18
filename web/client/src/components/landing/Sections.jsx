import { ArrowRight, FileSearch, KeyRound, ScrollText, ShieldAlert } from "lucide-react";
import SpotlightCard from "../reactbits/SpotlightCard/SpotlightCard";
import { StarButton } from "../ui";
import { spotlightProps } from "../reactbits/presets";
import { Wordmark } from "../brand/Logo";
import { BRAND } from "../../config/brand";
import { DEMO_MODE } from "../../config/mode";
import { CAPABILITIES, NAV_LINKS, PIPELINE, TECH } from "./content";
import { scrollToSection } from "./Navbar";

export function SectionHeader({ eyebrow, title, children, align = "left" }) {
  return (
    <div className={align === "center" ? "text-center mx-auto max-w-2xl" : "max-w-2xl"}>
      <p className="fq-eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-display font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-fg">{title}</h2>
      {children && <p className="mt-4 text-base sm:text-[17px] leading-relaxed text-fg-2">{children}</p>}
    </div>
  );
}


export function ProblemSection() {
  const points = [
    { icon: ScrollText, title: "Hours of manual reading", text: "Financial professionals, analysts, researchers and students spend significant time manually searching through lengthy annual reports, earnings statements and complex financial documents." },
    { icon: FileSearch, title: "Keyword search lacks context", text: "Traditional document search relies on keywords and struggles to understand context, financial tables and relationships between information." },
    { icon: ShieldAlert, title: "Unsupported AI answers", text: "Generic AI systems may produce unsupported financial answers without reliable document references." },
  ];
  return (
    <section className="relative border-t border-line bg-bg-2/60">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-[0.9fr_1.1fr] gap-12">
        <SectionHeader eyebrow="The problem" title="Financial answers are buried, and generic AI guesses.">
          FiscalQuarry addresses this through document-grounded retrieval and contextual answer generation: every answer is assembled from passages of your own documents and cites them.
        </SectionHeader>
        <ol className="grid gap-px rounded-2xl overflow-hidden border border-line bg-line">
          {points.map((p, i) => (
            <li key={p.title} className="bg-card p-6 sm:p-7 flex gap-5">
              <span className="font-mono text-[12px] text-gold pt-1">0{i + 1}</span>
              <div>
                <p className="flex items-center gap-2 font-display font-semibold text-fg">
                  <p.icon size={16} className="text-fg-2" aria-hidden /> {p.title}
                </p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-fg-2">{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="scroll-mt-16 mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28">
      <SectionHeader eyebrow="Platform capabilities" title="Built for document-grounded financial research.">
        Each capability below is implemented in the current codebase.
      </SectionHeader>
      <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CAPABILITIES.map((c) => (
          <SpotlightCard key={c.title} {...spotlightProps} className="!p-6 !rounded-2xl h-full">
            <div className="w-10 h-10 rounded-lg border border-line bg-elevated flex items-center justify-center text-gold">
              <c.icon size={18} aria-hidden />
            </div>
            <h3 className="mt-5 font-display font-semibold text-[16px] text-fg">{c.title}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{c.text}</p>
          </SpotlightCard>
        ))}
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-16 border-y border-line bg-bg-2/60">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28">
        <SectionHeader eyebrow="How FiscalQuarry works" title="From PDF to cited answer in nine stages.">
          A static view of the real pipeline in src/finance_rag. It explains the architecture; it is not a live view of processing.
        </SectionHeader>

        {/* Desktop: horizontal */}
        <ol className="mt-14 hidden xl:grid grid-cols-9 gap-0 relative">
          <div className="absolute left-[5.5%] right-[5.5%] top-[22px] h-px fq-flow-line" aria-hidden />
          {PIPELINE.map((s) => (
            <li key={s.n} className="relative flex flex-col items-center text-center px-1.5">
              <span className="relative z-10 w-11 h-11 rounded-full border border-gold/40 bg-card flex items-center justify-center text-gold shadow-[0_0_0_6px_var(--color-bg-2)]">
                <s.icon size={17} aria-hidden />
              </span>
              <span className="mt-4 font-mono text-[11px] text-gold">{s.n}</span>
              <span className="mt-1.5 text-[13px] font-medium leading-snug text-fg">{s.title}</span>
              <span className="mt-2 font-mono text-[10.5px] leading-snug text-muted">{s.tag}</span>
            </li>
          ))}
        </ol>

        {/* Mobile / tablet: vertical */}
        <ol className="mt-12 xl:hidden relative grid gap-5 md:grid-cols-2 md:gap-x-10">
          {PIPELINE.map((s, i) => (
            <li key={s.n} className="relative flex gap-4">
              <div className="flex flex-col items-center">
                <span className="w-10 h-10 rounded-full border border-gold/40 bg-card flex items-center justify-center text-gold shrink-0">
                  <s.icon size={16} aria-hidden />
                </span>
                {i < PIPELINE.length - 1 && <span className="flex-1 w-px mt-2 fq-flow-line-y md:hidden" aria-hidden />}
              </div>
              <div className="pb-2">
                <span className="font-mono text-[11px] text-gold">{s.n}</span>
                <p className="text-[15px] font-medium text-fg">{s.title}</p>
                <p className="mt-0.5 font-mono text-[11.5px] text-muted">{s.tag}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function TechSection() {
  return (
    <section id="technology" className="scroll-mt-16 mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28">
      <SectionHeader eyebrow="Technology stack" title="What FiscalQuarry is built with.">
        Taken from the repository's code and requirements, not from marketing copy.
      </SectionHeader>
      <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {TECH.map((g, gi) => (
          <div key={g.group} className={`rounded-2xl border border-line bg-card p-6 ${gi === TECH.length - 1 ? "lg:col-span-1" : ""}`}>
            <p className="fq-eyebrow !text-fg-2">{g.group}</p>
            <ul className="mt-4 divide-y divide-line/70">
              {g.items.map(([name, role]) => (
                <li key={name} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className="text-[14.5px] text-fg">{name}</span>
                  <span className="font-mono text-[11.5px] text-muted text-right">{role}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="rounded-2xl border border-dashed border-line p-6 flex flex-col justify-center">
          <KeyRound size={18} className="text-gold" aria-hidden />
          <p className="mt-3 text-[14px] leading-relaxed text-fg-2">
            Credentials (Gemini, Jina, Cohere, Qdrant, database, JWT secret) live only in the backend's environment. Nothing secret is shipped to the browser.
          </p>
        </div>
      </div>
    </section>
  );
}

export function FinalCTA({ onLaunch }) {
  return (
    <section className="relative isolate overflow-hidden border-t border-line">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[320px] rounded-full bg-gold/[0.09] blur-[100px] -z-10" aria-hidden />
      <div className="mx-auto max-w-3xl px-5 sm:px-8 py-24 sm:py-32 text-center">
        <h2 className="font-display font-semibold text-3xl sm:text-5xl tracking-[-0.02em] text-fg">Your Documents. Deeper Intelligence.</h2>
        <p className="mt-5 text-base sm:text-lg leading-relaxed text-fg-2">
          Explore financial information through intelligent retrieval, contextual analysis and transparent source-backed answers.
        </p>
        <div className="mt-9 flex justify-center">
          <StarButton size="lg" onClick={onLaunch}>
            {DEMO_MODE ? "Explore Interactive Demo" : "Launch FiscalQuarry"} <ArrowRight size={17} aria-hidden />
          </StarButton>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line bg-bg-2">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Wordmark size={28} />
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-fg-2">{BRAND.description}</p>
        </div>
        <nav aria-label="Footer">
          <p className="fq-eyebrow !text-fg-2">Navigate</p>
          <ul className="mt-4 space-y-2.5">
            {NAV_LINKS.map((l) => (
              <li key={l.id}>
                <a href={`#${l.id}`} onClick={(e) => { e.preventDefault(); scrollToSection(l.id); }} className="text-[14px] text-fg-2 hover:text-fg">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="fq-eyebrow !text-fg-2">Project</p>
          <ul className="mt-4 space-y-2.5 text-[14px]">
            <li><a href={BRAND.repoUrl} target="_blank" rel="noreferrer" className="text-fg-2 hover:text-fg">GitHub repository</a></li>
            <li className="text-muted leading-relaxed">
              Based on{" "}
              <a href={BRAND.upstreamUrl} target="_blank" rel="noreferrer" className="text-fg-2 hover:text-fg underline underline-offset-2">
                {BRAND.upstreamName}
              </a>{" "}
              by {BRAND.upstreamAuthor}, MIT License.
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-5 sm:px-8 py-6 text-[12.5px] leading-relaxed text-muted">
          FiscalQuarry is a research tool for reading documents you provide. It does not provide investment, legal, tax or accounting advice. AI-generated answers can be incomplete or wrong; verify figures against the cited source documents before relying on them.
        </p>
      </div>
    </footer>
  );
}
