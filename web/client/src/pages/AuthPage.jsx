import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Wordmark } from "../components/brand/Logo";
import { Button, ErrorBanner, PasswordField, TextField } from "../components/ui";
import { login, signup } from "../services/api";
import { BRAND, COLORS } from "../config/brand";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function StrataVisual() {
  // Abstract quarry terraces converging on an extracted gold core.
  const layers = [0, 1, 2, 3, 4, 5];
  return (
    <svg viewBox="0 0 400 260" className="w-full max-w-md" aria-hidden>
      <defs>
        <radialGradient id="core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={COLORS.gold} stopOpacity="0.5" />
          <stop offset="1" stopColor={COLORS.gold} stopOpacity="0" />
        </radialGradient>
      </defs>
      {layers.map((i) => {
        const inset = i * 26;
        const y = 40 + i * 28;
        return (
          <path
            key={i}
            d={`M${10 + inset} ${y} H${390 - inset}`}
            stroke={i === 5 ? COLORS.gold2 : COLORS.line}
            strokeWidth={i === 5 ? 1.5 : 1}
            strokeDasharray={i % 2 ? "3 6" : undefined}
            style={{ animation: `fq-strata ${10 + i * 2}s ease-in-out infinite`, animationDelay: `${-i}s` }}
          />
        );
      })}
      <path d="M10 40H36V68H62V96H88V124H114V152H140V180H260V152H286V124H312V96H338V68H364V40H390" stroke={COLORS.fg2} strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
      <circle cx="200" cy="150" r="60" fill="url(#core)" />
      <path d="M200 124L218 150L200 174L182 150Z" fill={COLORS.gold} />
      <path d="M182 150H218M200 124V174" stroke={COLORS.bg} strokeOpacity="0.5" strokeWidth="0.8" />
      {[[70, 60], [330, 60], [120, 120], [280, 120]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="2.5" fill={COLORS.gold2} />
          <path d={`M${x} ${y} L200 150`} stroke={COLORS.gold2} strokeOpacity="0.25" strokeDasharray="2 5" />
        </g>
      ))}
    </svg>
  );
}

export default function AuthPage({ mode, onModeChange, onAuthed, onBack }) {
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const firstRef = useRef(null);

  useEffect(() => {
    setErrors({});
    setFormError("");
    firstRef.current?.focus();
  }, [mode]);

  function validate() {
    const e = {};
    if (isSignup && !name.trim()) e.name = "Enter your name.";
    if (!email.trim()) e.email = "Enter your email address.";
    else if (!EMAIL_RE.test(email.trim())) e.email = "Enter a valid email address.";
    if (!password) e.password = "Enter your password.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setFormError("");
    setNotice("");
    if (!validate()) return;
    setLoading(true);
    try {
      if (isSignup) {
        await signup({ name: name.trim(), email: email.trim(), password });
        setPassword("");
        setNotice("Account created. Sign in to open your workspace.");
        onModeChange("signin");
      } else {
        await login({ email: email.trim(), password });
        onAuthed();
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-full grid lg:grid-cols-[1.05fr_1fr] bg-bg">
      {/* Brand side */}
      <aside className="relative isolate overflow-hidden hidden lg:flex flex-col justify-between border-r border-line bg-bg-2 p-12">
        <div className="absolute inset-0 fq-grid-bg [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)] -z-10" aria-hidden />
        <div className="absolute -bottom-32 -left-20 w-[520px] h-[520px] rounded-full bg-gold/[0.06] blur-[110px] -z-10" aria-hidden />
        <a href="#/" onClick={(e) => { e.preventDefault(); onBack(); }} aria-label="FiscalQuarry home">
          <Wordmark size={32} />
        </a>
        <div>
          <StrataVisual />
          <p className="mt-10 font-display text-3xl font-semibold tracking-tight text-fg">{BRAND.tagline}</p>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fg-2">
            Upload financial filings, ask questions in plain English and get answers that cite the exact source they came from.
          </p>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Document-grounded · Source-cited · Hybrid retrieval</p>
      </aside>

      {/* Form side */}
      <main className="flex flex-col min-h-full px-5 sm:px-10 py-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
            <ArrowLeft size={15} aria-hidden /> Back
          </Button>
          <span className="lg:hidden"><Wordmark size={26} /></span>
        </div>

        <div className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-[400px] fq-fade-up">
            <h1 className="font-display text-[28px] font-semibold tracking-tight text-fg">
              {isSignup ? "Create your account" : "Sign in to FiscalQuarry"}
            </h1>
            <p className="mt-2 text-[14.5px] text-fg-2">
              {isSignup ? "Start a research workspace for your financial documents." : "Welcome back. Continue your financial research."}
            </p>

            {notice && (
              <div role="status" className="mt-6 flex items-center gap-2.5 rounded-lg border border-success/30 bg-success/[0.07] px-3.5 py-2.5 text-[13px] text-[#a7f3d0]">
                <CheckCircle2 size={16} className="text-success" aria-hidden /> {notice}
              </div>
            )}
            <ErrorBanner message={formError} onDismiss={() => setFormError("")} className="mt-6" />

            <form className="mt-7 space-y-4" onSubmit={handleSubmit} noValidate>
              {isSignup && (
                <TextField ref={firstRef} label="Full name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="Alex Chen" />
              )}
              <TextField
                ref={isSignup ? undefined : firstRef}
                label="Email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                placeholder="you@company.com"
              />
              <PasswordField
                label="Password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
              />
              <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full !mt-6">
                {loading ? (isSignup ? "Creating account" : "Signing in") : isSignup ? "Create account" : "Sign in"}
              </Button>
            </form>

            <p className="mt-7 text-center text-[14px] text-fg-2">
              {isSignup ? "Already have an account?" : "New to FiscalQuarry?"}{" "}
              <button
                type="button"
                className="font-medium text-gold hover:text-champagne underline-offset-4 hover:underline cursor-pointer"
                onClick={() => { setNotice(""); onModeChange(isSignup ? "signin" : "signup"); }}
              >
                {isSignup ? "Sign in" : "Create an account"}
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
