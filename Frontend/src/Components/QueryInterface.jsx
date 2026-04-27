import React, { useState } from "react";
import {
  Search,
  Send,
  Loader2,
  Database,
  Table,
  Code,
  Lightbulb,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function QueryInterface({ onQuery, isLoading, steps }) {
  const [input, setInput] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onQuery(input);
    }
  };

  const stepItems = [
    { id: "selector", label: "Table Selection", icon: Table },
    { id: "generator", label: "SQL Generation", icon: Code },
    { id: "executor", label: "Execution", icon: Database },
    { id: "insights", label: "Insight Generation", icon: Lightbulb },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Search Input Area */}
      <form onSubmit={handleSubmit} className="relative group">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <Search className="w-5 h-5 text-zinc-500 group-focus-within:text-zinc-300 transition-colors" />
        </div>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about your data (e.g., 'What are the top customers ?')"
          className="w-full bg-zinc-900/50 border border-zinc-800 text-zinc-100 pl-12 pr-12 py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-zinc-700 transition-all placeholder:text-zinc-600"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="absolute inset-y-2 right-2 px-6 bg-zinc-100 text-zinc-950 rounded-xl font-bold hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>{isLoading ? "Processing" : "Analyze"}</span>
        </button>
      </form>

      {/* Progress Multi-Step Indicator */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stepItems.map((step) => {
          const isActive = steps[step.id];
          return (
            <div
              key={step.id}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-500 ${
                isActive
                  ? "bg-zinc-100/10 border-zinc-500 text-zinc-100 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                  : "bg-zinc-900/30 border-zinc-800 text-zinc-600 opacity-80"
              }`}
            >
              <step.icon
                className={`w-4 h-4 ${isActive ? "text-zinc-100" : "text-zinc-600"}`}
              />
              <span className="text-[10px] font-bold uppercase tracking-widest">
                {step.label}
              </span>

              {isActive && isLoading && (
                <motion.div
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-zinc-100"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Suggested Queries / Tips */}
      {!isLoading && !steps.insights && (
        <div className="flex flex-wrap gap-2 justify-center pt-2">
          <p className="text-[10px] text-zinc-600 uppercase font-bold tracking-widest w-full text-center m-3">
            Suggested Inquiries
          </p>
          {[
            "Anomalous transactions at 3 AM",
            "Revenue vs Total Spend",
            "Platinum customer demographics",
          ].map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => setInput(suggestion)}
              className="px-3 py-1.5 rounded-full border border-zinc-800 text-xs text-zinc-500 hover:border-zinc-600 hover:text-zinc-300 transition-colors bg-zinc-900/20"
            >
              "{suggestion}"
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
