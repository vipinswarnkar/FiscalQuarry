import { lazy, Suspense } from "react";
import Navbar from "../components/landing/Navbar";
import Hero from "../components/landing/Hero";
import { CapabilitiesSection, FinalCTA, Footer, HowItWorksSection, ProblemSection, TechSection } from "../components/landing/Sections";

// The WebGL carousel (and the ogl dependency) is split into its own chunk.
const Showcase = lazy(() => import("../components/landing/Showcase"));

export default function LandingPage({ onSignIn, onLaunch, onDemo }) {
  return (
    <div className="min-h-full bg-bg text-fg overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-md focus:bg-gold focus:px-3 focus:py-2 focus:text-bg">
        Skip to content
      </a>
      <Navbar onSignIn={onSignIn} onLaunch={onLaunch} />
      <main id="main">
        <Hero onLaunch={onLaunch} onDemo={onDemo} />
        <ProblemSection />
        <CapabilitiesSection />
        <Suspense fallback={<div className="h-[640px] border-t border-line" aria-hidden />}>
          <Showcase />
        </Suspense>
        <HowItWorksSection />
        <TechSection />
        <FinalCTA onLaunch={onLaunch} />
      </main>
      <Footer />
    </div>
  );
}
