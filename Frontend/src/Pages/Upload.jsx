import React, { useState, useCallback } from "react";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../services/api";
import { useSession } from "../context/SessionContext";

export default function Upload() {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const { startSession } = useSession();
  const navigate = useNavigate();

  const processFile = useCallback(async (f) => {
    if (!f?.name.endsWith(".csv")) {
      setError("Only CSV files are supported.");
      return;
    }
    setFile(f);
    setError(null);
    setResult(null);
    setUploading(true);

    try {
      const data = await api.uploadCSV(f);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }, []);

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) processFile(f);
    },
    [processFile],
  );

  const handleStartChat = () => {
    if (!result) return;
    startSession(result.session_id, {
      filename: result.session_id,
      tableName: result.table_name,
      rowCount: result.row_count,
      columns: result.columns,
    });
    navigate("/chat");
  };

  const handleQuery = () => {
    if (!result) return;
    startSession(result.session_id, {
      filename: result.session_id,
      tableName: result.table_name,
      rowCount: result.row_count,
    });
    navigate("/");
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">
            Upload Custom Data
          </h1>
          <p className="text-zinc-500 text-sm">
            Upload any CSV file and start asking questions about it. Your data
            stays in memory for this session only.
          </p>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`
            relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200
            ${
              dragging
                ? "border-violet-500 bg-violet-500/10"
                : "border-white/10 hover:border-violet-500/40 hover:bg-white/2"
            }
          `}
        >
          <input
            type="file"
            accept=".csv"
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            onChange={(e) =>
              e.target.files[0] && processFile(e.target.files[0])
            }
          />
          <div className="flex flex-col items-center gap-4 pointer-events-none">
            <div className="w-16 h-16 rounded-2xl bg-violet-500/20 flex items-center justify-center">
              <Icon
                icon="solar:upload-square-bold-duotone"
                className="text-violet-400"
                width={32}
              />
            </div>
            <div>
              <p className="text-white font-bold text-lg">Drop your CSV here</p>
              <p className="text-zinc-500 text-sm mt-1">or click to browse</p>
            </div>
            <p className="text-zinc-700 text-xs">
              Supports .csv files · Max 50MB
            </p>
          </div>
        </div>

        {/* Upload progress */}
        {uploading && (
          <div className="flex items-center gap-3 p-4 bg-violet-500/10 border border-violet-500/20 rounded-xl">
            <Icon
              icon="solar:refresh-bold-duotone"
              className="text-violet-400 animate-spin"
              width={20}
            />
            <p className="text-violet-300 text-sm font-medium">
              Processing {file?.name}…
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
            <Icon
              icon="solar:danger-triangle-bold-duotone"
              className="text-red-400"
              width={20}
            />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Result */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-4">
                  <Icon
                    icon="solar:check-circle-bold-duotone"
                    className="text-emerald-400"
                    width={22}
                  />
                  <div>
                    <p className="text-emerald-300 font-bold">
                      File loaded successfully
                    </p>
                    <p className="text-emerald-600 text-xs">{file?.name}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      label: "Rows",
                      value: result.row_count?.toLocaleString(),
                    },
                    { label: "Columns", value: result.columns?.length },
                    { label: "Table", value: result.table_name },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="bg-white/5 rounded-xl p-3 text-center"
                    >
                      <p className="text-white font-bold text-lg">{s.value}</p>
                      <p className="text-zinc-500 text-xs mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column list */}
              <div className="bg-white/3 border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">
                  Detected Columns
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.columns?.map((col) => (
                    <span
                      key={col}
                      className="px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/20 text-violet-300 text-xs font-mono"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>

              {/* Preview table */}
              {result.preview?.length > 0 && (
                <div className="bg-white/3 border border-white/5 rounded-2xl overflow-hidden">
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest px-5 py-3 border-b border-white/5">
                    Preview (first 5 rows)
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr>
                          {result.columns.map((c) => (
                            <th
                              key={c}
                              className="px-4 py-2 text-zinc-600 font-bold uppercase tracking-wider text-left whitespace-nowrap border-b border-white/5"
                            >
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.preview.map((row, i) => (
                          <tr key={i} className="border-b border-white/3">
                            {Object.values(row).map((v, j) => (
                              <td
                                key={j}
                                className="px-4 py-2 text-zinc-400 font-mono whitespace-nowrap"
                              >
                                {v === null ? (
                                  <span className="text-zinc-700 italic">
                                    null
                                  </span>
                                ) : (
                                  String(v)
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={handleQuery}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-zinc-200 text-sm font-bold hover:bg-white/10 transition-all"
                >
                  <Icon
                    icon="solar:magnifer-bold-duotone"
                    className="text-violet-400"
                    width={16}
                  />
                  One-shot Query
                </button>
                <button
                  onClick={handleStartChat}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-sm font-bold hover:from-violet-500 hover:to-fuchsia-500 transition-all shadow-lg shadow-violet-500/20"
                >
                  <Icon icon="solar:chat-round-dots-bold-duotone" width={16} />
                  Chat with this file
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
