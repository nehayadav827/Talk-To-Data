import React, { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { Icon } from "@iconify/react";

const PALETTE = ["#a855f7", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#f43f5e"];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#14082a] border border-violet-500/30 rounded-xl p-3 shadow-xl">
      <p className="text-zinc-400 text-xs mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-white font-bold text-sm">
          {typeof p.value === "number" ? p.value.toLocaleString() : p.value}
        </p>
      ))}
    </div>
  );
};

function SQLDropdown({ sql }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!sql) return null;

  return (
    <div className="border border-white/5 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-3 bg-white/3 hover:bg-white/5 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <Icon icon="solar:code-square-bold-duotone" className="text-violet-400" width={16} />
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
            View Generated SQL
          </span>
        </div>
        <Icon
          icon={open ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
          className="text-zinc-600"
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
            <div className="relative bg-[#0d0520] border-t border-white/5 p-5">
              <button
                onClick={copy}
                className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-violet-500/20 text-violet-300 text-xs font-bold hover:bg-violet-500/30 transition-colors flex items-center gap-1"
              >
                <Icon icon={copied ? "solar:check-circle-bold" : "solar:copy-bold"} width={12} />
                {copied ? "Copied!" : "Copy"}
              </button>
              <pre className="text-violet-300 text-xs font-mono whitespace-pre-wrap leading-relaxed pr-16">
                {sql}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Chart({ data, chartType, chartConfig }) {
  if (!chartType || chartType === "none" || !chartConfig || !data?.length) return null;

  const { xAxis, yAxis } = chartConfig;

  // Validate that the columns actually exist in the data
  if (!data[0]?.hasOwnProperty(xAxis) || !data[0]?.hasOwnProperty(yAxis)) return null;

  // Limit pie to 8 slices max
  const chartData = chartType === "pie" ? data.slice(0, 8) : data.slice(0, 50);

  return (
    <div className="bg-[#0a0419]/80 border border-white/5 rounded-2xl p-6 mt-2">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6">
        {chartType === "bar" ? "Bar Chart" : chartType === "line" ? "Trend Chart" : "Distribution"}
        {" · "}{yAxis} by {xAxis}
      </p>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "bar" ? (
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
              <XAxis
                dataKey={xAxis}
                stroke="#52525b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#71717a" }}
                angle={-30}
                textAnchor="end"
                interval={0}
                height={50}
              />
              <YAxis
                stroke="#52525b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#71717a" }}
                tickFormatter={(v) =>
                  typeof v === "number" && v >= 1000
                    ? `${(v / 1000).toFixed(0)}k`
                    : v
                }
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(168,85,247,0.08)" }} />
              <Bar dataKey={yAxis} radius={[6, 6, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          ) : chartType === "line" ? (
            <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
              <XAxis
                dataKey={xAxis}
                stroke="#52525b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#71717a" }}
                angle={-30}
                textAnchor="end"
                height={50}
              />
              <YAxis
                stroke="#52525b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#71717a" }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey={yAxis}
                stroke="#a855f7"
                strokeWidth={2.5}
                dot={{ fill: "#a855f7", r: 3, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "#d946ef" }}
              />
            </LineChart>
          ) : (
            <PieChart>
              <Pie
                data={chartData}
                dataKey={yAxis}
                nameKey={xAxis}
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={({ name, percent }) =>
                  `${String(name).slice(0, 12)} ${(percent * 100).toFixed(0)}%`
                }
                labelLine={false}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(v) => (
                  <span className="text-zinc-400 text-xs">{v}</span>
                )}
              />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function DataTable({ data }) {
  const [expanded, setExpanded] = useState(false);
  if (!data?.length) return null;

  const cols = Object.keys(data[0]);
  const displayed = expanded ? data : data.slice(0, 10);

  return (
    <div className="border border-white/5 rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 bg-white/3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Icon icon="solar:table-bold-duotone" className="text-violet-400" width={16} />
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
            Raw Data
          </span>
        </div>
        <span className="text-[10px] font-mono text-zinc-600">
          {data.length} rows · {cols.length} cols
        </span>
      </div>
      <div className="overflow-x-auto max-h-96">
        <table className="w-full text-left border-collapse text-sm">
          <thead className="sticky top-0 bg-[#0a0419]">
            <tr>
              {cols.map((k) => (
                <th
                  key={k}
                  className="px-5 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider whitespace-nowrap border-b border-white/5"
                >
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayed.map((row, i) => (
              <tr
                key={i}
                className="border-b border-white/3 hover:bg-violet-500/5 transition-colors"
              >
                {Object.values(row).map((val, j) => (
                  <td
                    key={j}
                    className="px-5 py-3 text-zinc-300 font-mono text-xs whitespace-nowrap"
                  >
                    {val === null || val === undefined ? (
                      <span className="text-zinc-700 italic">NULL</span>
                    ) : (
                      String(val)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.length > 10 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="w-full py-3 text-xs font-bold text-zinc-500 hover:text-zinc-300 bg-white/2 hover:bg-white/5 transition-colors flex items-center justify-center gap-1"
        >
          <Icon
            icon={expanded ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
            width={12}
          />
          {expanded ? "Show less" : `Show all ${data.length} rows`}
        </button>
      )}
    </div>
  );
}

export default function DataDisplay({ data, sql, insights, error }) {
  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-red-900/20 border border-red-500/20 p-6 rounded-2xl flex items-start gap-4"
      >
        <Icon icon="solar:danger-triangle-bold-duotone" className="text-red-400 shrink-0 mt-0.5" width={22} />
        <div>
          <p className="text-red-400 font-bold text-sm mb-1">Query Error</p>
          <p className="text-red-200/60 text-sm leading-relaxed">{error}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      {/* Summary — hero card */}
      <div className="relative bg-gradient-to-br from-violet-500/10 via-[#0d0520] to-fuchsia-500/5 border border-violet-500/20 rounded-2xl p-6 overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-violet-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="flex items-start gap-3 mb-4">
          <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center shrink-0">
            <Icon icon="solar:magic-stick-3-bold-duotone" className="text-violet-400" width={16} />
          </div>
          <div>
            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Answer</p>
          </div>
        </div>
        <p className="text-white text-base leading-relaxed font-medium">
          {insights?.summary || "Analysis complete."}
        </p>
        {insights?.basis && (
          <p className="mt-3 text-xs text-zinc-500 flex items-center gap-1.5">
            <Icon icon="solar:info-circle-bold" width={12} />
            {insights.basis}
          </p>
        )}
      </div>

      {/* Insights grid */}
      {insights?.insights?.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {insights.insights.map((insight, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-4 bg-white/3 border border-white/5 rounded-xl"
            >
              <div className="w-5 h-5 rounded-lg bg-fuchsia-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <Icon icon="solar:lightbulb-bold-duotone" className="text-fuchsia-400" width={12} />
              </div>
              <p className="text-zinc-300 text-sm leading-relaxed">{insight}</p>
            </div>
          ))}
        </div>
      )}

      {/* Chart */}
      <Chart
        data={data}
        chartType={insights?.chartType}
        chartConfig={insights?.chartConfig}
      />

      {/* SQL (hidden by default) */}
      <SQLDropdown sql={sql} />

      {/* Data table */}
      {data?.length > 0 && <DataTable data={data} />}
    </motion.div>
  );
}
