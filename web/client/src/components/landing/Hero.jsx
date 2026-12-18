import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, ChevronDown, FolderGit2, PlayCircle } from "lucide-react";
import MetaBalls from "../reactbits/MetaBalls/MetaBalls";
import Crosshair from "../reactbits/Crosshair/Crosshair";
import PixelCard from "../reactbits/PixelCard/PixelCard";
import { Button, StarButton, cx } from "../ui";
import { BRAND, COLORS } from "../../config/brand";
import { DEMO_MODE } from "../../config/mode";
import { useFinePointer, useMediaQuery, useReducedMotion } from "../../hooks/useMediaQuery";
import { useWebGL } from "../../hooks/useWebGL";
import { HERO_CARDS } from "./content";
import { scrollToSection } from "./Navbar";

function InfoCard({ card, index, open, onOpen, onClose, desktop }) {
  const panelId = useId();
  const Icon = card.icon;
  // Left-column cards open their panel over the right column and vice versa,
  // so the panel sits beside the card without moving the layout.
  const side = index % 2 === 0 ? "left-[calc(100%+12px)]" : "right-[calc(100%+12px)]";

  return (
    <div
      className="relative"
      onMouseEnter={desktop ? onOpen : undefined}
      onMouseLeave={desktop ? onClose : undefined}
      onFocus={desktop ? onOpen : undefined}
      onBlur={desktop ? (e) => !e.currentTarget.contains(e.relatedTarget) && onClose() : undefined}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <PixelCard
        theme="dark"
        colors={[COLORS.gold2, COLORS.champagne, "#64748B"]}
        glowColor={COLORS.gold}
        trigger="hover"
        shape="square"
        pixelSize={2}
        gap={7}
        speed={25}
        opacity={0.25}
        fade={0.75}
        radius={16}
        introDelay={index * 120}
        className="!w-full !h-[176px] sm:!h-[188px] !place-items-stretch"
        style={{ "--pixel-card-surface": `linear-gradient(180deg, ${COLORS.card} 0%, ${COLORS.bg2} 100%)` }}
      >
        <div className="flex flex-col h-full p-5 text-left" aria-describedby={open ? panelId : undefined}>
          <div className="w-9 h-9 rounded-lg border border-line bg-elevated/80 flex items-center justify-center text-gold">
            <Icon size={17} aria-hidden />
          </div>
          <p className="mt-auto font-display font-semibold text-[15px] text-fg">{card.title}</p>
          <p className="mt-1 text-[13px] leading-snug text-fg-2">{card.short}</p>
          {!desktop && (
            <button
              type="button"
              onClick={open ? onClose : onOpen}
              aria-expanded={open}
              aria-controls={panelId}
              className="mt-2 self-start inline-flex items-center gap-1 text-[12px] font-mono uppercase tracking-wider text-gold cursor-pointer"
            >
              {open ? "Less" : "More"} <ChevronDown size={13} className={cx("transition-transform", open && "rotate-180")} />
            </button>
          )}
        </div>
      </PixelCard>

      {open && (
        <div
          id={panelId}
          role="note"
          className={cx(
            "fq-glass rounded-2xl p-5 shadow-2xl fq-fade-up",
            desktop ? `absolute top-0 z-30 w-full min-h-full ${side}` : "mt-2"
          )}
          style={desktop ? { background: "var(--fq-glass-strong)" } : undefined}
        >
          <p className="fq-eyebrow mb-2">{card.title}</p>
          <p className="text-[13.5px] leading-relaxed text-fg">{card.full}</p>
        </div>
      )}
    </div>
  );
}

export default function Hero({ onLaunch, onDemo }) {
  const heroRef = useRef(null);
  const finePointer = useFinePointer();
  const desktop = useMediaQuery("(min-width: 1024px)") && finePointer;
  const wide = useMediaQuery("(min-width: 768px)");
  const reduced = useReducedMotion();
  const webgl2 = useWebGL(2);
  const [openCard, setOpenCard] = useState(null);

  useEffect(() => {
    if (!desktop) return;
    setOpenCard(null);
  }, [desktop]);

  const showBalls = wide && webgl2 && !reduced;

  return (
    <section id="overview" ref={heroRef} className="relative isolate overflow-hidden scroll-mt-16 flex flex-col justify-center" style={{ minHeight: "calc(100svh - var(--fq-nav-h))" }}>
      <div className="absolute inset-0 fq-grid-bg [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" aria-hidden />
      <div className="absolute -top-40 right-[-10%] w-[720px] h-[720px] rounded-full bg-gold/[0.06] blur-[120px]" aria-hidden />

      {showBalls ? (
        <div className="absolute inset-y-0 right-0 w-full lg:w-[62%] opacity-60 [mask-image:radial-gradient(ellipse_at_60%_50%,black_25%,transparent_70%)]" aria-hidden>
          <MetaBalls
            color={COLORS.gold2}
            cursorBallColor={COLORS.champagne}
            variant="contour"
            motion="drift"
            ballCount={10}
            speed={0.15}
            animationSize={34}
            gooeyness={0.45}
            stretch={0.3}
            wobble={0.3}
            lineWidth={1}
            rings={3}
            cursorBallSize={2.2}
            clickBurst={false}
            enableTransparency
          />
        </div>
      ) : (
        <div className="absolute inset-0 [background:radial-gradient(ellipse_at_70%_40%,rgba(168,139,85,0.14),transparent_60%)]" aria-hidden />
      )}

      {finePointer && !reduced && (
        <Crosshair
          containerRef={heroRef}
          color={COLORS.gold}
          thickness={1}
          opacity={0.3}
          lineStyle="dashed"
          targetEffect="lock"
          showCoordinates={desktop}
          fade={0.4}
          gap={10}
          clickPulse={false}
          hideCursor={false}
          style={{ zIndex: 5 }}
        />
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 w-full pt-12 pb-20 lg:py-16 grid lg:grid-cols-[1.05fr_1fr] gap-14 lg:gap-12 items-center">
        <div className="max-w-xl">
          <p className="fq-eyebrow">Advanced Financial Document Intelligence</p>
          <h1 className="mt-5 font-display font-semibold tracking-[-0.03em] text-[44px] leading-[1.02] sm:text-6xl lg:text-[72px] text-fg">
            FiscalQuarry
          </h1>
          <p className="mt-3 font-display text-2xl sm:text-3xl tracking-tight text-gold">Unearth Financial Intelligence.</p>
          <p className="mt-6 text-base sm:text-lg leading-relaxed text-fg-2">
            Transform complex financial documents into clear, contextual and source-backed intelligence using advanced Retrieval-Augmented Generation.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            {DEMO_MODE ? (
              <StarButton size="lg" onClick={onDemo}>
                Explore Interactive Demo <ArrowRight size={17} aria-hidden />
              </StarButton>
            ) : (
              <>
                <StarButton size="lg" onClick={onLaunch}>
                  Launch Workspace <ArrowRight size={17} aria-hidden />
                </StarButton>
                <Button variant="outline" size="lg" onClick={onDemo}>
                  <PlayCircle size={17} aria-hidden /> Explore Interactive Demo
                </Button>
              </>
            )}
            <a
              href={BRAND.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg border border-line text-fg text-[15px] hover:border-gold/50 hover:text-champagne transition-colors"
            >
              <FolderGit2 size={17} aria-hidden /> View GitHub Repository
            </a>
          </div>
          <p className="mt-4 max-w-lg text-[12.5px] leading-relaxed text-muted">
            The interactive demo runs entirely in your browser with prepared answers. The Python backends and vector database aren't hosted publicly to keep running costs at zero.
            {BRAND.demoVideoUrl && (
              <>
                {" "}
                <a href={BRAND.demoVideoUrl} target="_blank" rel="noreferrer" className="text-fg-2 underline underline-offset-2 hover:text-fg">Watch the video demo</a>{" "}
                to see the live RAG pipeline.
              </>
            )}
          </p>
          <dl className="mt-10 grid grid-cols-3 max-w-md border-t border-line pt-5 text-[12px] font-mono uppercase tracking-wider">
            {[["Retrieval", "BM25 + Vector"], ["Rerank", "Cohere"], ["Answers", "Cited"]].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted">{k}</dt>
                <dd className="mt-1 text-fg-2 normal-case tracking-normal">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 w-full max-w-xl lg:justify-self-end" role="list" aria-label="About FiscalQuarry">
          {HERO_CARDS.map((card, i) => (
            <div role="listitem" key={card.key} className={openCard === card.key ? "relative z-20" : "relative"}>
              <InfoCard
                card={card}
                index={i}
                desktop={desktop}
                open={openCard === card.key}
                onOpen={() => setOpenCard(card.key)}
                onClose={() => setOpenCard((k) => (k === card.key ? null : k))}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
