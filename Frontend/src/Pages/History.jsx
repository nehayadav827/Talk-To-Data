import React from "react";
import { Icon } from "@iconify/react";
import { useHistory } from "../hooks/useHistory";
import { motion } from "framer-motion";

export default function History() {
  const { history, clearHistory } = useHistory();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white">Query History</h1>
            <p className="text-zinc-500 text-sm mt-1">
              {history.length} saved queries
            </p>
          </div>
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold hover:bg-red-500/20 transition-colors"
            >
              <Icon icon="solar:trash-bin-minimalistic-bold" width={14} />
              Clear All
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="text-center py-24">
            <Icon
              icon="solar:history-bold-duotone"
              className="text-zinc-700 mx-auto mb-4"
              width={48}
            />
            <p className="text-zinc-600">
              No queries yet. Start asking questions!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="p-5 bg-white/3 border border-white/5 rounded-2xl hover:border-violet-500/20 transition-colors group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm truncate">
                      {entry.query}
                    </p>
                    {entry.summary && (
                      <p className="text-zinc-500 text-xs mt-1.5 leading-relaxed line-clamp-2">
                        {entry.summary}
                      </p>
                    )}
                  </div>
                  <p className="text-zinc-700 text-[10px] whitespace-nowrap shrink-0">
                    {new Date(entry.timestamp).toLocaleString()}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
