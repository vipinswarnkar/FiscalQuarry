import { useEffect, useRef, useState } from "react";
import {
  FolderOpen, LogOut, MessageSquare, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pencil, Pin, PinOff, Plus, Search, Trash2,
} from "lucide-react";
import { LogoMark, Wordmark } from "../brand/Logo";
import { Button, IconButton, Modal, StarButton, Tooltip, cx } from "../ui";

function ChatRow({ chat, active, onSelect, onPin, onRename, onDelete }) {
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(chat.title || "New Chat");
  const ref = useRef(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e) => !ref.current?.contains(e.target) && setMenu(false);
    const esc = (e) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const save = () => {
    setEditing(false);
    if (title.trim() && title.trim() !== chat.title) onRename(title);
  };

  const docs = chat.documents?.length || 0;

  return (
    <li ref={ref} className="relative group">
      {editing ? (
        <div className="px-2 py-1.5">
          <input
            autoFocus
            aria-label="Analysis name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") { setTitle(chat.title || "New Chat"); setEditing(false); }
            }}
            className="w-full h-8 rounded-md border border-gold/50 bg-bg px-2 text-[13px] text-fg outline-none"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={onSelect}
          aria-current={active ? "page" : undefined}
          className={cx(
            "w-full text-left rounded-lg pl-3 pr-9 py-2 transition-colors cursor-pointer relative",
            active ? "bg-elevated text-fg" : "text-fg-2 hover:bg-elevated/60 hover:text-fg"
          )}
        >
          {active && <span className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-gold" aria-hidden />}
          <span className="flex items-center gap-1.5">
            {chat.pinned && <Pin size={11} className="text-gold shrink-0" aria-label="Pinned" />}
            <span className="truncate text-[13.5px]">{chat.title || "New Chat"}</span>
          </span>
          <span className="block font-mono text-[10.5px] text-muted mt-0.5">
            {docs ? `${docs} document${docs > 1 ? "s" : ""}` : "No documents"}
          </span>
        </button>
      )}

      {!editing && (
        <button
          type="button"
          aria-label={`Actions for ${chat.title || "New Chat"}`}
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
          className={cx(
            "absolute right-1.5 top-2 w-7 h-7 rounded-md flex items-center justify-center text-muted hover:text-fg hover:bg-[#232a34] transition-opacity cursor-pointer",
            menu ? "opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100"
          )}
        >
          <MoreHorizontal size={15} />
        </button>
      )}

      {menu && (
        <div role="menu" className="absolute right-1 top-10 z-50 w-44 rounded-lg border border-line bg-elevated shadow-2xl py-1 text-[13px] fq-fade-up">
          <button role="menuitem" type="button" onClick={() => { setMenu(false); onPin(); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-fg hover:bg-[#232a34] cursor-pointer">
            {chat.pinned ? <PinOff size={14} /> : <Pin size={14} />} {chat.pinned ? "Unpin" : "Pin"}
          </button>
          <button role="menuitem" type="button" onClick={() => { setMenu(false); setTitle(chat.title || "New Chat"); setEditing(true); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-fg hover:bg-[#232a34] cursor-pointer">
            <Pencil size={14} /> Rename
          </button>
          <button role="menuitem" type="button" onClick={() => { setMenu(false); onDelete(); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-error hover:bg-error/10 cursor-pointer">
            <Trash2 size={14} /> Delete
          </button>
        </div>
      )}
    </li>
  );
}

export default function Sidebar({ ws, view, onView, collapsed, onToggleCollapse, onLogout, onNavigate, drawer, exitLabel = "Log out", ExitIcon = LogOut, libraryLabel = "Document library" }) {
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const filtered = query.trim() ? ws.chats.filter((c) => (c.title || "New Chat").toLowerCase().includes(query.trim().toLowerCase())) : ws.chats;
  const mini = collapsed && !drawer;
  const user = ws.user || { name: "", email: "" };

  const select = (id) => {
    ws.setActiveChatId(id);
    onView("chat");
    onNavigate?.();
  };
  const startNew = async () => {
    await ws.newChat();
    onView("chat");
    onNavigate?.();
  };

  return (
    <div className={cx("h-full flex flex-col bg-bg-2", !drawer && "border-r border-line")}>
      <div className={cx("h-14 shrink-0 flex items-center border-b border-line", mini ? "justify-center px-2" : "justify-between px-3.5")}>
        {mini ? (
          <Tooltip label="Expand sidebar" side="right">
            <button type="button" onClick={onToggleCollapse} aria-label="Expand sidebar" className="cursor-pointer rounded-lg">
              <LogoMark size={30} />
            </button>
          </Tooltip>
        ) : (
          <>
            <Wordmark size={28} />
            {!drawer && (
              <IconButton label="Collapse sidebar" size={32} onClick={onToggleCollapse}>
                <PanelLeftClose size={17} />
              </IconButton>
            )}
          </>
        )}
      </div>

      <div className={cx("shrink-0 pt-3 space-y-1", mini ? "px-2 flex flex-col items-center" : "px-3")}>
        {mini ? (
          <>
            <Tooltip label="New analysis" side="right">
              <IconButton label="New analysis" onClick={startNew} className="!text-gold border border-gold/30"><Plus size={18} /></IconButton>
            </Tooltip>
            <Tooltip label="Conversations" side="right">
              <IconButton label="Conversations" onClick={() => onView("chat")} className={view === "chat" ? "bg-elevated !text-fg" : ""}><MessageSquare size={17} /></IconButton>
            </Tooltip>
            <Tooltip label={libraryLabel} side="right">
              <IconButton label={libraryLabel} onClick={() => onView("library")} className={view === "library" ? "bg-elevated !text-fg" : ""}><FolderOpen size={17} /></IconButton>
            </Tooltip>
          </>
        ) : (
          <>
            <StarButton size="sm" onClick={startNew} className="w-full !justify-start">
              <Plus size={16} aria-hidden /> Start New Analysis
            </StarButton>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => { onView("library"); onNavigate?.(); }}
                aria-current={view === "library" ? "page" : undefined}
                className={cx(
                  "w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13.5px] transition-colors cursor-pointer",
                  view === "library" ? "bg-elevated text-fg" : "text-fg-2 hover:bg-elevated/60 hover:text-fg"
                )}
              >
                <FolderOpen size={16} className={view === "library" ? "text-gold" : ""} aria-hidden /> {libraryLabel}
                <span className="ml-auto font-mono text-[11px] text-muted">{ws.library.length}</span>
              </button>
            </div>
            <div className="relative pt-1">
              <Search size={14} className="absolute left-3 top-1/2 translate-y-[-30%] text-muted" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search analyses"
                aria-label="Search conversations"
                className="w-full h-9 rounded-lg border border-line bg-bg pl-8 pr-2 text-[13px] text-fg placeholder:text-muted outline-none focus:border-gold/50"
              />
            </div>
          </>
        )}
      </div>

      <nav aria-label="Conversations" className="flex-1 min-h-0 overflow-y-auto mt-3 pb-3">
        {!mini && <p className="px-4 pb-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">Analyses</p>}
        {mini ? (
          <ul className="flex flex-col items-center gap-1 px-2">
            {ws.chats.slice(0, 12).map((c) => (
              <li key={c.id}>
                <Tooltip label={c.title || "New Chat"} side="right">
                  <button
                    type="button"
                    onClick={() => select(c.id)}
                    aria-label={c.title || "New Chat"}
                    className={cx(
                      "w-9 h-9 rounded-lg flex items-center justify-center font-mono text-[12px] uppercase transition-colors cursor-pointer",
                      c.id === ws.activeChatId && view === "chat" ? "bg-elevated text-gold" : "text-fg-2 hover:bg-elevated/60"
                    )}
                  >
                    {(c.title || "N").trim().charAt(0)}
                  </button>
                </Tooltip>
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <p className="px-4 py-3 text-[13px] text-muted">{query ? "No analyses match your search." : "No analyses yet."}</p>
        ) : (
          <ul className="px-2 space-y-0.5">
            {filtered.map((c) => (
              <ChatRow
                key={c.id}
                chat={c}
                active={c.id === ws.activeChatId && view === "chat"}
                onSelect={() => select(c.id)}
                onPin={() => ws.togglePin(c.id)}
                onRename={(t) => ws.renameChat(c.id, t)}
                onDelete={() => setPendingDelete(c)}
              />
            ))}
          </ul>
        )}
      </nav>

      <div className={cx("shrink-0 border-t border-line p-2.5", mini && "flex flex-col items-center gap-1")}>
        {mini ? (
          <>
            <Tooltip label={user.email || user.name} side="right">
              <span className="w-9 h-9 rounded-full bg-elevated border border-line flex items-center justify-center text-[13px] font-semibold text-gold">
                {(user.name || "U").charAt(0).toUpperCase()}
              </span>
            </Tooltip>
            <Tooltip label={exitLabel} side="right">
              <IconButton label={exitLabel} onClick={onLogout}><ExitIcon size={16} /></IconButton>
            </Tooltip>
            <Tooltip label="Expand sidebar" side="right">
              <IconButton label="Expand sidebar" onClick={onToggleCollapse}><PanelLeftOpen size={16} /></IconButton>
            </Tooltip>
          </>
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
            <span className="w-9 h-9 rounded-full bg-elevated border border-line flex items-center justify-center text-[13px] font-semibold text-gold shrink-0">
              {(user.name || "U").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] text-fg truncate">{user.name || " "}</p>
              <p className="text-[12px] text-muted truncate">{user.email}</p>
            </div>
            <IconButton label={exitLabel} size={32} onClick={onLogout}><ExitIcon size={16} /></IconButton>
          </div>
        )}
      </div>

      <Modal open={!!pendingDelete} onClose={() => setPendingDelete(null)} title="Delete analysis">
        <div className="p-6">
          <h2 className="font-display font-semibold text-lg text-fg">Delete this analysis?</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-2">
            “{pendingDelete?.title || "New Chat"}” and its messages will be deleted. Uploaded documents stay in your library.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Cancel</Button>
            <Button
              variant="secondary"
              className="!text-error !border-error/30 hover:!bg-error/10"
              onClick={() => { ws.deleteChat(pendingDelete.id); setPendingDelete(null); }}
            >
              <Trash2 size={15} aria-hidden /> Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
