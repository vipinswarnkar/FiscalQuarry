import { useCallback, useRef, useState } from "react";
import { FolderOpen, Menu, PanelRight } from "lucide-react";
import Sidebar from "../components/layout/Sidebar";
import ContextPanel from "../components/layout/ContextPanel";
import ChatView from "../components/chat/ChatView";
import DocumentLibrary from "../components/documents/DocumentLibrary";
import { Button, Drawer, IconButton, Spinner, StatusBadge, cx } from "../components/ui";
import { LogoMark } from "../components/brand/Logo";
import { useWorkspace } from "../hooks/useWorkspace";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { clearToken } from "../services/api";

export default function WorkspacePage({ onLogout }) {
  const ws = useWorkspace();
  return (
    <WorkspaceShell
      ws={ws}
      onLogout={() => {
        clearToken();
        onLogout();
      }}
    />
  );
}

// Layout shared by Live Mode and the frontend-only demo (src/demo), which passes
// its own `ws` object with the same shape.
export function WorkspaceShell({ ws, onLogout, exitLabel, ExitIcon, libraryLabel, headerActions, banner, renderLibrary }) {
  const lg = useMediaQuery("(min-width: 1024px)");
  const xl = useMediaQuery("(min-width: 1280px)");
  const [view, setView] = useState("chat");
  const [collapsed, setCollapsed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(() => window.matchMedia("(min-width: 1280px)").matches);
  const [panelTab, setPanelTab] = useState("docs");
  const [focus, setFocus] = useState({ messageId: null, marker: null });
  const fileRef = useRef(null);
  const retryRef = useRef(null);

  const openUpload = useCallback(() => fileRef.current?.click(), []);
  const onRetry = useCallback((doc) => {
    retryRef.current = doc;
    fileRef.current?.click();
  }, []);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const retrying = retryRef.current;
    retryRef.current = null;
    if (!file) return;
    const doc = await ws.uploadFile(file);
    if (doc && retrying && doc.id !== retrying.id) {
      ws.setUploadError(`That file is different from “${retrying.filename}”, so it was added as a new document. Choose the original PDF to retry it.`);
    }
    if (doc && !xl) setPanelTab("docs");
  };

  const onCite = useCallback((messageId, marker) => {
    setFocus({ messageId: marker == null ? null : messageId, marker });
    if (marker != null && xl) {
      setPanelOpen(true);
      setPanelTab("sources");
    }
  }, [xl]);

  const logout = onLogout;

  if (ws.initializing) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 bg-bg">
        <LogoMark size={40} />
        <p className="flex items-center gap-2 text-[14px] text-fg-2"><Spinner /> Opening your workspace…</p>
      </div>
    );
  }

  if (ws.initError) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
        <LogoMark size={40} />
        <p className="font-display text-xl text-fg">The workspace could not load.</p>
        <p className="max-w-md text-[14px] text-fg-2">{ws.initError}</p>
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => window.location.reload()}>Try again</Button>
          <Button variant="ghost" onClick={logout}>Sign out</Button>
        </div>
      </div>
    );
  }

  const sidebarProps = { ws, view, onView: setView, onLogout: logout, exitLabel, ExitIcon, libraryLabel };
  const panelProps = {
    ws, focus, onFocus: (id, m) => setFocus({ messageId: m == null ? null : id, marker: m }),
    tab: panelTab, onTab: setPanelTab, onClose: () => setPanelOpen(false), onUploadClick: openUpload,
    onOpenLibrary: () => { setView("library"); if (!xl) setPanelOpen(false); }, onRetry,
  };
  const docs = ws.currentDocs;

  return (
    <div className="h-full flex bg-bg text-fg overflow-hidden">
      <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={onFile} aria-hidden tabIndex={-1} />

      {lg ? (
        <div className={cx("shrink-0 transition-[width] duration-200", collapsed ? "w-[64px]" : "w-[272px]")}>
          <Sidebar {...sidebarProps} collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
        </div>
      ) : (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} label="Navigation" width={288}>
          <Sidebar {...sidebarProps} drawer onNavigate={() => setNavOpen(false)} />
        </Drawer>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 shrink-0 flex items-center gap-2 border-b border-line px-2.5 sm:px-4 bg-bg/80 backdrop-blur-md">
          {!lg && (
            <IconButton label="Open navigation" onClick={() => setNavOpen(true)}><Menu size={19} /></IconButton>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display font-semibold text-[15px] text-fg">
              {view === "library" ? libraryLabel || "Document library" : ws.activeChat.title || "New Chat"}
            </h1>
            {view === "chat" && (
              <p className="flex items-center gap-1.5 text-[12px] text-muted truncate">
                {docs.length === 0 ? (
                  "No documents attached"
                ) : (
                  <>
                    <span className="truncate">{docs.length === 1 ? docs[0].filename : `${docs.length} documents attached`}</span>
                    {docs.some((d) => d.status === "parsing") && <StatusBadge status="parsing" className="!h-4 !text-[9.5px]" />}
                    {docs.some((d) => d.status === "failed") && <StatusBadge status="failed" className="!h-4 !text-[9.5px]" />}
                  </>
                )}
              </p>
            )}
          </div>
          {headerActions}
          {view === "library" ? (
            <Button size="sm" variant="ghost" onClick={() => setView("chat")}>Back to analysis</Button>
          ) : (
            <IconButton label="Document library" onClick={() => setView("library")} className="lg:hidden"><FolderOpen size={18} /></IconButton>
          )}
          <IconButton
            label={panelOpen ? "Hide documents and sources" : "Show documents and sources"}
            aria-pressed={panelOpen}
            onClick={() => setPanelOpen((o) => !o)}
            className={panelOpen && xl ? "bg-elevated !text-fg" : ""}
          >
            <PanelRight size={18} />
          </IconButton>
        </header>

        {banner}
        {view === "library" ? (
          renderLibrary ? renderLibrary({ onBack: () => setView("chat") }) : <DocumentLibrary ws={ws} onUploadClick={openUpload} onRetry={onRetry} />
        ) : (
          <ChatView ws={ws} onUploadClick={openUpload} focus={focus} onCite={onCite} />
        )}
      </div>

      {xl ? (
        panelOpen && (
          <aside className="w-[320px] shrink-0 border-l border-line" aria-label="Documents and sources">
            <ContextPanel {...panelProps} />
          </aside>
        )
      ) : (
        <Drawer open={panelOpen} onClose={() => setPanelOpen(false)} side="right" label="Documents and sources" width={340}>
          <ContextPanel {...panelProps} />
        </Drawer>
      )}
    </div>
  );
}
