import { COLORS } from "../../config/brand";

// FiscalQuarry mark: a terraced quarry cross-section (layers of a financial
// document being excavated) holding a faceted gold core (the extracted insight).
export function LogoMark({ size = 28, framed = true, className = "", title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {framed && <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill={COLORS.card} stroke={COLORS.line} />}
      <path d="M4 10H8.5V15.5H12V22H20V15.5H23.5V10H28" stroke={COLORS.fg} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="miter" />
      <path d="M4 10H8.5M23.5 10H28" stroke={COLORS.gold2} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 11.2L19.6 15.6L16 20L12.4 15.6Z" fill={COLORS.gold} />
      <path d="M12.4 15.6H19.6M16 11.2V20" stroke={COLORS.bg} strokeWidth="0.6" opacity="0.55" />
    </svg>
  );
}

export function Wordmark({ size = 28, className = "", compact = false }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {!compact && (
        <span className="font-display font-semibold tracking-tight text-fg" style={{ fontSize: size * 0.62 }}>
          Fiscal<span className="text-gold">Quarry</span>
        </span>
      )}
    </span>
  );
}
