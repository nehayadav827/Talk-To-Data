import React, { useState, useRef, useEffect } from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../services/api";
import { useSession } from "../context/SessionContext";

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"} gap-3`}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shrink-0 mt-1">
          <Icon
            icon="solar:database-bold-duotone"
            className="text-white"
            width={14}
          />
        </div>
      )}
      <div
        className={`max-w-[75%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
          isUser
            ? "bg-violet-600 text-white rounded-br-sm"
            : "bg-white/5 border border-white/8 text-zinc-200 rounded-bl-sm"
        }`}
      >
        {msg.content}
        {msg.error && (
          <p className="mt-2 text-red-400 text-xs flex items-center gap-1">
            <Icon icon="solar:danger-circle-bold" width={12} />
            {msg.error}
          </p>
        )}
        {msg.basis && (
          <p className="mt-2 text-xs text-zinc-500 border-t border-white/10 pt-2 flex items-center gap-1">
            <Icon icon="solar:info-circle-bold" width={11} />
            {msg.basis}
          </p>
        )}
        {msg.insights?.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {msg.insights.map((ins, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-zinc-400 text-xs"
              >
                <span className="text-violet-400 mt-0.5">→</span>
                {ins}
              </li>
            ))}
          </ul>
        )}
        {msg.rowCount > 0 && (
          <p className="mt-2 text-[10px] text-zinc-600 font-mono">
            {msg.rowCount} rows returned
          </p>
        )}
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center shrink-0 mt-1">
          <Icon
            icon="solar:user-bold-duotone"
            className="text-zinc-400"
            width={14}
          />
        </div>
      )}
    </motion.div>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm your data analyst. Ask me anything about your database — I'll answer in plain English.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef(null);

  const {
    sessionInfo,
    useCustomSource,
    setUseCustomSource,
    activeSessionId,
    appendHistory,
  } = useSession();

  // Build conversation history from messages for API
  const getHistory = () =>
    messages
      .filter(
        (m) =>
          m.role === "user" ||
          (m.role === "assistant" && typeof m.content === "string"),
      )
      .map((m) => ({ role: m.role, content: m.content }));

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // When the source changes mid-chat, insert a system-style notice
  const prevSourceRef = useRef(activeSessionId);
  useEffect(() => {
    if (prevSourceRef.current !== activeSessionId) {
      prevSourceRef.current = activeSessionId;
      const label =
        useCustomSource && sessionInfo
          ? `Switched to uploaded file: ${sessionInfo.tableName}`
          : "Switched back to the default database (4 tables).";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `ℹ️ ${label}` },
      ]);
    }
  }, [activeSessionId, useCustomSource, sessionInfo]);

  const send = async () => {
    const query = input.trim();
    if (!query || isLoading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: query }]);
    setIsLoading(true);

    try {
      const data = await api.analyze(query, activeSessionId, getHistory());
      const botMsg = {
        role: "assistant",
        content: data.insights?.summary || "Done.",
        insights: data.insights?.insights,
        basis: data.insights?.basis,
        rowCount: data.data?.length,
      };
      setMessages((prev) => [...prev, botMsg]);
      appendHistory(query, data.insights?.summary || "");
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, something went wrong.",
          error: err.message,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        content: "Chat cleared. What would you like to know?",
      },
    ]);
    api.clearHistory(activeSessionId).catch(() => {});
  };

  const hasCustomFile = sessionInfo !== null;

  return (
    <div className="flex flex-col flex-1 h-[calc(100vh-0px)]">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#08021a]/60 backdrop-blur-xl gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
            <Icon
              icon="solar:chat-round-dots-bold-duotone"
              className="text-white"
              width={16}
            />
          </div>
          <div>
            <p className="text-white font-bold text-sm">Chat with your data</p>
            <p className="text-zinc-600 text-[10px] uppercase tracking-wider">
              Conversational mode
            </p>
          </div>
        </div>

        {/* ── Data Source Selector (only when a CSV is uploaded) ── */}
        {hasCustomFile && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/8 bg-white/3">
            <Icon
              icon="solar:database-bold-duotone"
              className="text-zinc-600"
              width={13}
            />
            <span className="text-[10px] text-zinc-600 font-medium">
              Source:
            </span>

            {/* Default DB */}
            <button
              onClick={() => setUseCustomSource(false)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                !useCustomSource
                  ? "bg-violet-600 text-white shadow shadow-violet-500/30"
                  : "bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10"
              }`}
            >
              <Icon icon="solar:server-bold-duotone" width={11} />
              Database
            </button>

            {/* Custom CSV */}
            <button
              onClick={() => setUseCustomSource(true)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                useCustomSource
                  ? "bg-emerald-600 text-white shadow shadow-emerald-500/30"
                  : "bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10"
              }`}
            >
              <Icon icon="solar:file-text-bold-duotone" width={11} />
              {sessionInfo?.tableName ?? "CSV"}
            </button>
          </div>
        )}

        <button
          onClick={clearChat}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-500 hover:text-zinc-200 text-xs font-medium transition-colors"
        >
          <Icon icon="solar:trash-bin-minimalistic-bold" width={13} />
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
        <AnimatePresence>
          {messages.map((msg, i) => (
            <Message key={i} msg={msg} />
          ))}
        </AnimatePresence>

        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
              <Icon
                icon="solar:database-bold-duotone"
                className="text-white"
                width={14}
              />
            </div>
            <div className="bg-white/5 border border-white/8 rounded-2xl px-5 py-3.5 flex items-center gap-2">
              {[0, 0.15, 0.3].map((delay, i) => (
                <motion.div
                  key={i}
                  animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
                  transition={{ repeat: Infinity, duration: 1, delay }}
                  className="w-1.5 h-1.5 rounded-full bg-violet-400"
                />
              ))}
            </div>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-6 pb-6 pt-3 border-t border-white/5 bg-[#08021a]/60 backdrop-blur-xl">
        <div className="flex items-end gap-3 bg-white/3 border border-white/8 rounded-2xl px-4 py-3 focus-within:border-violet-500/40 transition-colors">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask a question about your data… (Enter to send)"
            rows={1}
            className="flex-1 bg-transparent text-white text-sm placeholder:text-zinc-600 resize-none focus:outline-none leading-relaxed max-h-32"
            style={{ fieldSizing: "content" }}
            disabled={isLoading}
          />
          <button
            onClick={send}
            disabled={!input.trim() || isLoading}
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center text-white disabled:opacity-30 hover:from-violet-500 hover:to-fuchsia-500 transition-all shrink-0 shadow-lg shadow-violet-500/20"
          >
            <Icon icon="solar:arrow-up-bold" width={16} />
          </button>
        </div>
        <p className="text-center text-[10px] text-zinc-700 mt-2">
          Enter to send · Shift+Enter for newline
          {hasCustomFile && (
            <span className="ml-2 text-zinc-700">
              · Querying:{" "}
              <span
                className={
                  useCustomSource ? "text-emerald-600" : "text-violet-600"
                }
              >
                {useCustomSource
                  ? (sessionInfo?.tableName ?? "uploaded file")
                  : "default database"}
              </span>
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
