import { useState } from "react";
import FlexCarousel from "../reactbits/FlexCarousel/FlexCarousel";
import { useMediaQuery, useReducedMotion } from "../../hooks/useMediaQuery";
import { useWebGL } from "../../hooks/useWebGL";
import { SHOWCASE } from "./content";
import { SectionHeader } from "./Sections";

function StaticGrid() {
  return (
    <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {SHOWCASE.map((s) => (
        <figure key={s.title} className="rounded-2xl border border-line bg-card overflow-hidden">
          <img src={s.src} alt={s.alt} className="w-full aspect-[4/3] object-cover" loading="lazy" />
          <figcaption className="p-5">
            <p className="font-display font-semibold text-fg">{s.title}</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-fg-2">{s.desc}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function Showcase() {
  const webgl = useWebGL(1);
  const reduced = useReducedMotion();
  const small = useMediaQuery("(max-width: 639px)");
  const [index, setIndex] = useState(0);
  const item = SHOWCASE[index] || SHOWCASE[0];
  const useCarousel = webgl && !reduced && !small;

  return (
    <section aria-labelledby="explore-title" className="border-t border-line">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28">
        <div id="explore-title">
          <SectionHeader eyebrow="Use cases" title="Explore Financial Intelligence.">
            Drag, scroll or use the arrow keys. Click a card to focus it and read what FiscalQuarry does there.
          </SectionHeader>
        </div>

        {useCarousel ? (
          <>
            <div className="mt-10 relative h-[440px] lg:h-[520px] rounded-2xl border border-line bg-bg-2/60 overflow-hidden">
              <FlexCarousel
                items={SHOWCASE}
                ariaLabel="FiscalQuarry use cases"
                preset="ribbon"
                intro="rise"
                fit="landscape"
                gap={16}
                radius={12}
                cardHeight={0.56}
                dispersion={0.12}
                bend={0.3}
                focusOnClick
                captions
                autoplay={false}
                onChange={(i) => setIndex(i)}
                onSelect={(i) => setIndex(i)}
              />
            </div>
            <div className="mt-5 grid md:grid-cols-[auto_1fr] gap-3 md:gap-8 items-start rounded-2xl border border-line bg-card p-6" aria-live="polite">
              <p className="font-display font-semibold text-lg text-fg md:min-w-[260px]">
                <span className="font-mono text-[12px] text-gold mr-3">{String(index + 1).padStart(2, "0")}</span>
                {item.title}
              </p>
              <p className="text-[15px] leading-relaxed text-fg-2">{item.desc}</p>
            </div>
          </>
        ) : (
          <StaticGrid />
        )}
      </div>
    </section>
  );
}
