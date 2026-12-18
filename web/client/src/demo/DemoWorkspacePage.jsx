import { useState } from "react";
import { Home, Network, RotateCcw } from "lucide-react";
import { WorkspaceShell } from "../pages/WorkspacePage";
import { Button, IconButton, Modal } from "../components/ui";
import { BRAND } from "../config/brand";
import { useDemoWorkspace } from "./useDemoWorkspace";
import DocumentPreview from "./DocumentPreview";
import ArchitectureModal from "./ArchitectureModal";

export function DemoBadge({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border border-gold/35 bg-gold/[0.08] font-mono text-[10.5px] uppercase tracking-[0.1em] text-gold whitespace-nowrap ${className}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden />
      Interactive Demo — Recorded RAG Responses
    </span>
  );
}

export default function DemoWorkspacePage({ onExit }) {
  const ws = useDemoWorkspace();
  const [archOpen, setArchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <>
      <WorkspaceShell
        ws={ws}
        onLogout={onExit}
        exitLabel="Return to landing page"
        ExitIcon={Home}
        libraryLabel="Document preview"
        headerActions={
          <>
            <IconButton label="How the RAG pipeline works" onClick={() => setArchOpen(true)}><Network size={18} /></IconButton>
            <IconButton label="Reset demo" onClick={() => setResetOpen(true)}><RotateCcw size={17} /></IconButton>
          </>
        }
        banner={
          <div className="shrink-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-bg-2/70 px-3 sm:px-4 py-2">
            <DemoBadge />
            <p className="text-[12px] text-muted leading-snug">
              Answers are prepared samples, not live inference. The Python backends aren't hosted publicly to keep running costs at zero.
              {BRAND.demoVideoUrl && (
                <>
                  {" "}
                  <a href={BRAND.demoVideoUrl} target="_blank" rel="noreferrer" className="text-fg-2 underline underline-offset-2 hover:text-fg">Watch the video</a>{" "}
                  to see the live pipeline.
                </>
              )}
            </p>
          </div>
        }
        renderLibrary={({ onBack }) => (
          <DocumentPreview
            document={ws.demo.document}
            entries={ws.demo.entries}
            onAsk={(q) => {
              onBack();
              ws.send(q);
            }}
          />
        )}
      />

      <ArchitectureModal open={archOpen} onClose={() => setArchOpen(false)} />

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset demo">
        <div className="p-6">
          <h2 className="font-display font-semibold text-lg text-fg">Reset the demo?</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-2">This clears every demo conversation saved in this browser and starts a fresh analysis.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => { ws.demo.reset(); setResetOpen(false); }}>
              <RotateCcw size={15} aria-hidden /> Reset demo
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
