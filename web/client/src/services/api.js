// All calls to the FiscalQuarry web backend (web/server, FastAPI on port 8000).
// Routes, payloads and the JWT storage key ("token") are unchanged from the original app.

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const TOKEN_KEY = "token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function parseError(res, fallback) {
  const data = await res.json().catch(() => ({}));
  const detail = Array.isArray(data.detail)
    ? data.detail.map((d) => d.msg).join(", ")
    : data.detail;
  return new Error(detail || fallback || `Request failed with status ${res.status}`);
}

export async function authFetch(endpoint, options = {}) {
  const token = getToken();
  const isForm = options.body instanceof FormData;
  const headers = {
    ...(isForm ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error("Could not reach the FiscalQuarry server. Check that the web backend is running.");
  }

  if (res.status === 401) {
    clearToken();
    window.location.reload();
    throw new Error("Session expired. Please sign in again.");
  }
  if (res.status === 204) return null;
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function signup({ name, email, password }) {
  const res = await fetch(`${API_BASE_URL}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  }).catch(() => {
    throw new Error("Could not reach the FiscalQuarry server.");
  });
  if (!res.ok) throw await parseError(res, "Signup failed");
  return res.json();
}

export async function login({ email, password }) {
  const form = new URLSearchParams();
  form.append("username", email);
  form.append("password", password);
  const res = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  }).catch(() => {
    throw new Error("Could not reach the FiscalQuarry server.");
  });
  if (!res.ok) throw await parseError(res, "Login failed");
  const data = await res.json();
  setToken(data.access_token);
  return data;
}

export const api = {
  me: () => authFetch("/me"),
  listConversations: () => authFetch("/conversations"),
  getConversation: (id) => authFetch(`/conversations/${id}`),
  createConversation: (title = "New Chat") =>
    authFetch("/conversations", { method: "POST", body: JSON.stringify({ title }) }),
  updateConversation: (id, patch) =>
    authFetch(`/conversations/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  deleteConversation: (id) => authFetch(`/conversations/${id}`, { method: "DELETE" }),
  listMessages: (id) => authFetch(`/conversations/${id}/messages`),
  sendMessage: (id, content) =>
    authFetch(`/conversations/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ role: "user", content }),
    }),
  listDocuments: () => authFetch("/documents"),
  // The backend de-duplicates by content hash: re-uploading a failed file retries ingestion.
  uploadDocument: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return authFetch("/documents", { method: "POST", body: fd });
  },
  attachDocument: (conversationId, documentId) =>
    authFetch(`/conversations/${conversationId}/documents`, {
      method: "POST",
      body: JSON.stringify({ document_id: documentId }),
    }),
};
