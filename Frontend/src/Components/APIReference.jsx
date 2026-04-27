import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";

const endpoints = [
  {
    method: "POST",
    path: "/api/analyze",
    desc: "Run a natural language query against the database.",
    request: `{
  "query": "Who are the top 5 customers by revenue?",
  "session_id": "default",
  "conversation_history": [
    { "role": "user", "content": "Previous question" },
    { "role": "assistant", "content": "Previous answer" }
  ]
}`,
    response: `{
  "data": [ { "customer_name": "Alice", "total_revenue": 240000 }, ... ],
  "columns": ["customer_name", "total_revenue"],
  "sql": "SELECT customer_name, SUM(amount) AS total_revenue FROM orders ...",
  "relevant_tables": "customers, orders",
  "insights": {
    "summary": "Alice leads with ₹2.4M in total revenue.",
    "insights": ["Top 5 customers drive 41% of revenue"],
    "chartType": "bar",
    "chartConfig": { "xAxis": "customer_name", "yAxis": "total_revenue" },
    "basis": "Ranked by cumulative order value"
  }
}`,
  },
  {
    method: "POST",
    path: "/api/upload-csv",
    desc: "Upload a CSV file and create an isolated analysis session.",
    request: `// multipart/form-data
FormData {
  file: <your-file.csv>
}`,
    response: `{
  "session_id": "uuid-string",
  "table_name": "your_file",
  "row_count": 1200,
  "columns": ["col1", "col2", "col3"],
  "preview": [ { "col1": "val", ... }, ... ]
}`,
  },
  {
    method: "GET",
    path: "/api/schema",
    desc: "Retrieve the database schema for a session.",
    request: `// Query param: ?session_id=default`,
    response: `{
  "schema": "DATABASE SCHEMA:\\n- customers: id (INTEGER), name (TEXT)...",
  "summary": "• customers (5 columns: id, name, email, ...)"
}`,
  },
  {
    method: "POST",
    path: "/api/clear-history",
    desc: "Clear the conversation history for a session.",
    request: `{
  "session_id": "default"
}`,
    response: `{
  "status": "cleared"
}`,
  },
  {
    method: "GET",
    path: "/api/health",
    desc: "Check if the backend is running.",
    request: `// No body`,
    response: `{
  "status": "ok",
  "sessions": ["default", "uuid-1", "uuid-2"]
}`,
  },
];

const METHOD_COLORS = {
  GET: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
  POST: "bg-violet-500/15 text-violet-300 border-violet-500/20",
  DELETE: "bg-red-500/15 text-red-300 border-red-500/20",
};

function Endpoint({ ep }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("request");

  return (
    <div className="border border-white/5 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 bg-white/2 hover:bg-white/4 transition-colors text-left"
      >
        <span
          className={`px-2.5 py-1 rounded-lg border text-[10px] font-black tracking-wider ${METHOD_COLORS[ep.method]}`}
        >
          {ep.method}
        </span>
        <code className="text-zinc-300 text-sm font-mono flex-1">
          {ep.path}
        </code>
        <span className="text-zinc-600 text-xs hidden md:block">{ep.desc}</span>
        <Icon
          icon={open ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
          className="text-zinc-600 shrink-0"
          width={14}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5 p-5 space-y-4">
              <p className="text-zinc-400 text-sm">{ep.desc}</p>

              <div className="flex gap-2">
                {["request", "response"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                      tab === t
                        ? "bg-violet-500/20 text-violet-300"
                        : "text-zinc-600 hover:text-zinc-300"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <pre className="bg-[#0d0520] border border-white/5 rounded-xl p-4 text-xs font-mono text-violet-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                {tab === "request" ? ep.request : ep.response}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function APIReference() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">API Reference</h1>
          <p className="text-zinc-500 text-sm">
            Base URL:{" "}
            <code className="text-violet-400 font-mono bg-violet-500/10 px-2 py-0.5 rounded-md">
              https://insight-forge-backend.onrender.com/
            </code>
          </p>
        </div>

        <div className="flex items-center gap-3 p-4 bg-amber-500/8 border border-amber-500/15 rounded-xl">
          <Icon
            icon="solar:info-circle-bold-duotone"
            className="text-amber-400 shrink-0"
            width={18}
          />
          <p className="text-amber-300/80 text-xs leading-relaxed">
            All endpoints accept and return JSON unless noted. CORS is open by
            default for local development.
          </p>
        </div>

        <div className="space-y-3">
          {endpoints.map((ep) => (
            <Endpoint key={ep.path} ep={ep} />
          ))}
        </div>
      </div>
    </div>
  );
}
