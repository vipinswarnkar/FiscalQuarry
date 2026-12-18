import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "../brand/Logo";
import { Button, StarButton, IconButton } from "../ui";
import { NAV_LINKS } from "./content";
import { DEMO_MODE } from "../../config/mode";

export function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function Navbar({ onSignIn, onLaunch }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const go = (e, id) => {
    e.preventDefault();
    setOpen(false);
    scrollToSection(id);
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-200 border-b ${
        scrolled || open ? "bg-bg/80 backdrop-blur-xl border-line" : "bg-transparent border-transparent"
      }`}
    >
      <nav className="mx-auto max-w-7xl h-16 px-5 sm:px-8 flex items-center justify-between gap-4" aria-label="Primary">
        <a href="#/" onClick={(e) => go(e, "overview")} className="shrink-0" aria-label="FiscalQuarry home">
          <Wordmark size={30} />
        </a>

        <ul className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((l) => (
            <li key={l.id}>
              <a href={`#${l.id}`} onClick={(e) => go(e, l.id)} className="px-3 py-2 rounded-md text-sm text-fg-2 hover:text-fg transition-colors">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden lg:flex items-center gap-2">
          {!DEMO_MODE && <Button variant="ghost" onClick={onSignIn}>Sign In</Button>}
          <StarButton size="sm" onClick={onLaunch}>{DEMO_MODE ? "Explore Interactive Demo" : "Launch Workspace"}</StarButton>
        </div>

        <IconButton className="lg:hidden" label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </IconButton>
      </nav>

      {open && (
        <div id="mobile-nav" className="lg:hidden border-t border-line bg-bg/95 backdrop-blur-xl px-5 pb-5 pt-2 fq-fade-up">
          <ul className="flex flex-col">
            {NAV_LINKS.map((l) => (
              <li key={l.id}>
                <a href={`#${l.id}`} onClick={(e) => go(e, l.id)} className="block py-3 text-[15px] text-fg-2 hover:text-fg border-b border-line/60">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className={`mt-4 grid gap-3 ${DEMO_MODE ? "grid-cols-1" : "grid-cols-2"}`}>
            {!DEMO_MODE && <Button variant="secondary" onClick={() => { setOpen(false); onSignIn(); }}>Sign In</Button>}
            <Button variant="primary" onClick={() => { setOpen(false); onLaunch(); }}>{DEMO_MODE ? "Explore Interactive Demo" : "Launch Workspace"}</Button>
          </div>
        </div>
      )}
    </header>
  );
}
