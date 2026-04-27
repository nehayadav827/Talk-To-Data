// Central API service — edit BASE_URL to point to your backend

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  analyze: (query, sessionId = "default", conversationHistory = []) =>
    request("/api/analyze", {
      method: "POST",
      body: JSON.stringify({
        query,
        session_id: sessionId,
        conversation_history: conversationHistory,
      }),
    }),

  uploadCSV: (file) => {
    const form = new FormData();
    form.append("file", file);
    return fetch(`${BASE_URL}/api/upload-csv`, { method: "POST", body: form }).then((r) => {
      if (!r.ok) throw new Error("Upload failed");
      return r.json();
    });
  },

  getSchema: (sessionId = "default") =>
    request(`/api/schema?session_id=${sessionId}`),

  clearHistory: (sessionId = "default") =>
    request("/api/clear-history", {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId }),
    }),

  health: () => request("/api/health"),
};

