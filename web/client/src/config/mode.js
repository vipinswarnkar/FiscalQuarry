// VITE_DEMO_MODE=true builds a frontend-only demo: no backend, auth, database or API keys.
// Unset or false keeps the full-stack Live Mode.
export const DEMO_MODE = String(import.meta.env.VITE_DEMO_MODE || "").toLowerCase() === "true";
