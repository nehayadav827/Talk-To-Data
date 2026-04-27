import React, { useState } from "react";
import { Icon } from "@iconify/react";
import QueryInterface from "../Components/QueryInterface";
import DataDisplay from "../Components/DataDisplay";
import { api } from "../services/api";
import { useHistory } from "../hooks/useHistory";
import { useSession } from "../context/SessionContext";

const FEATURES = [
  {
    icon: "solar:shield-check-bold-duotone",
    label: "Read-only",
    desc: "Secure read-only database access",
  },
  {
    icon: "solar:cpu-bold-duotone",
    label: "Multi-agent",
    desc: "4-agent pipeline: select → generate → execute → explain",
  },
  {
    icon: "solar:chart-2-bold-duotone",
    label: "Visualized",
    desc: "Auto-picks the best chart for your data",
  },
];

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [steps, setSteps] = useState({
    selector: false,
    generator: false,
    executor: false,
    insights: false,
  });

  const {
    sessionInfo,
    useCustomSource,
    setUseCustomSource,
    activeSessionId,
    conversationHistory,
    appendHistory,
  } = useSession();
  const { addEntry } = useHistory();

  const handleQuery = async (query) => {
    setIsLoading(true);
    setError(null);
    setResults(null);
    setSteps({
      selector: true,
      generator: true,
      executor: false,
      insights: false,
    });

    try {
      const data = await api.analyze(
        query,
        activeSessionId,
        conversationHistory,
      );
      setSteps({
        selector: true,
        generator: true,
        executor: true,
        insights: true,
      });
      setResults(data);
      appendHistory(query, data.insights?.summary || "");
      addEntry({
        query,
        summary: data.insights?.summary,
        sessionId: activeSessionId,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Only show the data source banner when there is a custom CSV loaded
  const hasCustomFile = sessionInfo !== null;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-10">
        {/* Hero */}
        <section className="text-center space-y-4 pt-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 text-xs font-bold uppercase tracking-widest mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            AI-Powered Data Analysis
          </div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
            Ask your database
            <br />
            <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              in plain English.
            </span>
          </h1>
          <p className="text-zinc-500 text-base max-w-xl mx-auto leading-relaxed">
            A 4-agent system transforms your question into verified SQL insights
            — with transparent data sources and clear answers.
          </p>
        </section>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-3">
          {FEATURES.map((f) => (
            <div
              key={f.label}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/3 border border-white/8 text-zinc-400 text-xs font-medium"
            >
              <Icon icon={f.icon} className="text-violet-400" width={14} />
              <span>{f.desc}</span>
            </div>
          ))}
        </div>

        {/* ── Data Source Selector (only when a CSV is uploaded) ── */}
        {hasCustomFile && (
          <div className="flex items-center gap-3 p-3 rounded-2xl border border-white/8 bg-white/3">
            <Icon
              icon="solar:database-bold-duotone"
              className="text-zinc-500 shrink-0"
              width={18}
            />
            <span className="text-xs text-zinc-500 font-medium mr-1">
              Data source:
            </span>

            {/* Default DB button */}
            <button
              onClick={() => setUseCustomSource(false)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                !useCustomSource
                  ? "bg-violet-600 text-white shadow shadow-violet-500/30"
                  : "bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10"
              }`}
            >
              <Icon icon="solar:server-bold-duotone" width={13} />
              Default Database
            </button>

            {/* Divider */}
            <span className="text-zinc-700 text-xs">or</span>

            {/* Custom CSV button */}
            <button
              onClick={() => setUseCustomSource(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                useCustomSource
                  ? "bg-emerald-600 text-white shadow shadow-emerald-500/30"
                  : "bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10"
              }`}
            >
              <Icon icon="solar:file-text-bold-duotone" width={13} />
              {sessionInfo?.tableName ?? "Uploaded CSV"}
            </button>

            {/* Active source label */}
            <span className="ml-auto text-[10px] text-zinc-600 font-mono">
              {useCustomSource
                ? `→ ${sessionInfo?.rowCount?.toLocaleString() ?? "?"} rows · ${sessionInfo?.columns?.length ?? "?"} cols`
                : "→ 4 tables"}
            </span>
          </div>
        )}

        {/* Query */}
        <QueryInterface
          onQuery={handleQuery}
          isLoading={isLoading}
          steps={steps}
        />

        {/* Results */}
        {results ? (
          <DataDisplay {...results} />
        ) : error ? (
          <DataDisplay data={[]} sql="" insights={{}} error={error} />
        ) : null}
      </div>
    </div>
  );
}
