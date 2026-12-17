import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Eye, EyeOff, Loader2, X } from "lucide-react";
import StarBorder from "../reactbits/StarBorder/StarBorder";
import { COLORS } from "../../config/brand";

const cx = (...c) => c.filter(Boolean).join(" ");

/* ---------- Buttons ---------- */
const BTN_VARIANTS = {
  primary: "bg-gold text-bg hover:bg-champagne font-semibold",
  secondary: "bg-elevated text-fg border border-line hover:border-[#343b47] hover:bg-[#1e242d]",
  ghost: "text-fg-2 hover:text-fg hover:bg-elevated",
  outline: "border border-line text-fg hover:border-gold/50 hover:text-champagne",
  danger: "text-error hover:bg-error/10",
};
const BTN_SIZES = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-md",
  md: "h-10 px-4 text-sm gap-2 rounded-lg",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-lg",
};

export const Button = forwardRef(function Button(
  { variant = "secondary", size = "md", loading = false, className, children, disabled, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 select-none",
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className
      )}
      {...rest}
    >
      {loading && <Loader2 size={15} className="fq-spin" aria-hidden />}
      {children}
    </button>
  );
});

export const IconButton = forwardRef(function IconButton({ label, className, children, size = 36, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex items-center justify-center rounded-lg text-fg-2 hover:text-fg hover:bg-elevated transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0",
        className
      )}
      style={{ width: size, height: size }}
      {...rest}
    >
      {children}
    </button>
  );
});

/* Primary call-to-action with the React Bits StarBorder treatment (used sparingly). */
export function StarButton({ children, className, size = "md", as = "button", ...rest }) {
  const pad = size === "lg" ? "!px-7 !py-3.5 text-[15px]" : size === "sm" ? "!px-3.5 !py-2 text-[13px]" : "!px-5 !py-2.5 text-sm";
  return (
    <StarBorder
      as={as}
      theme="dark"
      color={COLORS.gold}
      trailColor={COLORS.gold2}
      duration={5}
      stars={1}
      thickness={1}
      radius={11}
      glow={0.35}
      hover="lap"
      sparkle={false}
      backgroundColor={COLORS.elevated}
      textColor={COLORS.fg}
      borderColor="rgba(212,180,119,0.28)"
      className={cx("font-semibold gap-2", pad, className)}
      {...rest}
    >
      {children}
    </StarBorder>
  );
}

/* ---------- Surfaces ---------- */
export function Card({ className, children, as: Tag = "div", ...rest }) {
  return (
    <Tag className={cx("rounded-xl border border-line bg-card", className)} {...rest}>
      {children}
    </Tag>
  );
}

/* ---------- Inputs ---------- */
export const TextField = forwardRef(function TextField({ label, error, hint, className, id, right, ...rest }, ref) {
  const autoId = useId();
  const fieldId = id || autoId;
  const describedBy = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className="block text-[13px] font-medium text-fg-2 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy}
          className={cx(
            "w-full h-11 rounded-lg bg-bg-2 border px-3.5 text-[15px] text-fg placeholder:text-muted outline-none transition-colors",
            "focus:border-gold/60 focus:ring-2 focus:ring-gold/15",
            error ? "border-error/60" : "border-line hover:border-[#323844]",
            right && "pr-11"
          )}
          {...rest}
        />
        {right && <div className="absolute inset-y-0 right-1 flex items-center">{right}</div>}
      </div>
      {error ? (
        <p id={`${fieldId}-err`} className="mt-1.5 text-[12.5px] text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className="mt-1.5 text-[12.5px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export const PasswordField = forwardRef(function PasswordField(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      ref={ref}
      type={show ? "text" : "password"}
      right={
        <IconButton label={show ? "Hide password" : "Show password"} size={34} onClick={() => setShow((s) => !s)}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </IconButton>
      }
      {...props}
    />
  );
});

/* ---------- Feedback ---------- */
const STATUS = {
  ready: { label: "Ready", cls: "text-success bg-success/10 border-success/25", dot: "bg-success" },
  parsing: { label: "Parsing", cls: "text-gold bg-gold/10 border-gold/25", dot: "bg-gold fq-pulse-dot" },
  failed: { label: "Failed", cls: "text-error bg-error/10 border-error/25", dot: "bg-error" },
};
export function StatusBadge({ status, className }) {
  const s = STATUS[status] || { label: status || "Unknown", cls: "text-fg-2 bg-elevated border-line", dot: "bg-muted" };
  return (
    <span className={cx("inline-flex items-center gap-1.5 h-5 px-2 rounded-full border font-mono text-[10.5px] uppercase tracking-wider", s.cls, className)}>
      <span className={cx("w-1.5 h-1.5 rounded-full", s.dot)} aria-hidden />
      {s.label}
    </span>
  );
}

export function CitationBadge({ n, active, onClick, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={`Source ${n}${title ? `: ${title}` : ""}`}
      aria-pressed={active}
      className={cx(
        "fq-cite inline-flex items-center justify-center min-w-[1.35rem] h-[1.2rem] px-1 mx-[1px] align-[0.1em] rounded-[5px] border font-mono text-[10.5px] font-semibold leading-none transition-colors cursor-pointer",
        active ? "bg-gold text-bg border-gold" : "bg-gold/10 text-gold border-gold/30 hover:bg-gold/20"
      )}
    >
      {n}
    </button>
  );
}

export function Spinner({ size = 16, className }) {
  return <Loader2 size={size} className={cx("fq-spin text-gold", className)} aria-hidden />;
}

export function ErrorBanner({ message, onDismiss, action, className }) {
  if (!message) return null;
  return (
    <div role="alert" className={cx("flex items-start gap-3 rounded-lg border border-error/30 bg-error/[0.07] px-3.5 py-2.5 text-[13px] text-[#fecaca]", className)}>
      <AlertTriangle size={16} className="text-error mt-0.5 shrink-0" aria-hidden />
      <span className="flex-1 min-w-0 break-words">{message}</span>
      {action}
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss error" className="text-error/80 hover:text-error cursor-pointer">
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }) {
  return (
    <div className={cx("flex flex-col items-center text-center px-6 py-10", className)}>
      {Icon && (
        <div className="w-11 h-11 rounded-xl border border-line bg-elevated flex items-center justify-center text-gold mb-4">
          <Icon size={20} aria-hidden />
        </div>
      )}
      <p className="font-display font-semibold text-fg">{title}</p>
      {children && <div className="mt-1.5 text-sm text-fg-2 max-w-sm leading-relaxed">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Tooltip({ label, children, side = "top" }) {
  const pos = side === "right" ? "left-full ml-2 top-1/2 -translate-y-1/2" : "bottom-full mb-2 left-1/2 -translate-x-1/2";
  return (
    <span className="relative inline-flex group/tt">
      {children}
      <span
        role="tooltip"
        className={cx(
          "pointer-events-none absolute z-50 whitespace-nowrap rounded-md border border-line bg-elevated px-2 py-1 text-[12px] text-fg shadow-lg opacity-0 transition-opacity duration-150 group-hover/tt:opacity-100 group-focus-within/tt:opacity-100",
          pos
        )}
      >
        {label}
      </span>
    </span>
  );
}

/* ---------- Modal / Drawer ---------- */
export function Modal({ open, onClose, title, children, className, labelledBy }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : title}
        aria-labelledby={labelledBy}
        className={cx("relative w-full max-w-md rounded-2xl fq-glass shadow-2xl outline-none fq-fade-up", className)}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export function Drawer({ open, onClose, side = "left", children, label, width = 288 }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <div className={cx("fixed inset-0 z-[90]", open ? "" : "pointer-events-none")} aria-hidden={!open}>
      <div
        className={cx("absolute inset-0 bg-black/60 transition-opacity duration-200", open ? "opacity-100" : "opacity-0")}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        inert={open ? undefined : ""}
        className={cx(
          "absolute top-0 bottom-0 bg-bg-2 border-line shadow-2xl transition-transform duration-200 flex flex-col max-w-[88vw]",
          side === "left" ? "left-0 border-r" : "right-0 border-l",
          open ? "translate-x-0" : side === "left" ? "-translate-x-full" : "translate-x-full"
        )}
        style={{ width }}
      >
        {children}
      </aside>
    </div>
  );
}

export { cx };
