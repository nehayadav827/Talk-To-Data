import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";

const sections = [
  {
    id: "overview",
    title: "Overview",
    icon: "solar:home-2-bold-duotone",
    content: `Talk2Data is a multi-agent AI system that translates natural language questions into SQL queries, executes them against your database, and returns plain-English answers with visualizations.

The system uses a 4-agent pipeline:
1. **Table Selector** — identifies which tables are relevant to your question
2. **SQL Generator** — writes a precise SQLite query using the relevant schema
3. **Execution Agent** — runs the query safely with automatic retry and error correction
4. **Insight Generator** — interprets results and produces a human-readable answer

All agents run on the Groq API using LLaMA 3.3 70B for fast, reliable responses.`,
  },
  {
    id: "quickstart",
    title: "Quick Start",
    icon: "solar:play-bold-duotone",
    content: `**1. Start the backend**
\`\`\`bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
\`\`\`

**2. Add your CSVs**
Place your CSV files in the \`Database/\` folder at the project root. The backend loads all CSV files automatically on startup.

**3. Start the frontend**
\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`

**4. Open your browser**
Navigate to \`http://localhost:5173\` and start asking questions.`,
  },
  {
    id: "modes",
    title: "Query Modes",
    icon: "solar:chat-round-dots-bold-duotone",
    content: `**Home (Single Query)**
Ask a one-off question. Each query is independent. Best for exploring data quickly.

**Chat (Conversational)**
A full chat interface where each message builds on the previous. The agent remembers what was discussed and can follow up references like "show me more details about the second one."

**Custom Data**
Upload your own CSV file. The system extracts the schema automatically and creates an isolated session. You can then switch to Chat mode to have a full conversation with your file.`,
  },
  {
    id: "agents",
    title: "Agent Pipeline",
    icon: "solar:cpu-bold-duotone",
    content: `**Agent 1: Table Selector**
Reads the full schema and returns only the table names needed to answer the question. This reduces noise in subsequent prompts and improves SQL accuracy.

**Agent 2: SQL Generator**
Uses the filtered tables and full schema to write a SQLite query. Rules enforced: readable aliases, 500-row limit by default, ORDER BY required for ranking questions, and explicit metric declarations for ambiguous queries like "best customer."

**Agent 3: Execution Agent**
Runs the SQL against the in-memory SQLite database. If execution fails, it automatically sends the error + original SQL back to the LLM for correction and retries up to 2 times before surfacing the error.

**Agent 4: Insight Generator**
Analyzes the result data and produces a structured JSON response containing a direct summary, actionable insights, chart type recommendation, and axis configuration for visualization.`,
  },
  {
    id: "prompts",
    title: "Customizing Prompts",
    icon: "solar:document-text-bold-duotone",
    content: `All agent prompts live in \`backend/prompts/prompts.py\`. You can edit them without touching any business logic.

Key prompts:
- \`TABLE_SELECTOR_PROMPT\` — controls how tables are selected
- \`SQL_GENERATOR_PROMPT\` — controls SQL style, limits, and ranking behavior  
- \`INSIGHT_GENERATOR_PROMPT\` — controls the summary tone and chart selection rules
- \`META_RESPONSE_PROMPT\` — handles schema/structure questions
- \`SQL_FIX_PROMPT\` — used for automatic error recovery

Model settings and row limits are in \`backend/config/settings.py\`.`,
  },
  {
    id: "custom-data",
    title: "Custom CSV Upload",
    icon: "solar:upload-square-bold-duotone",
    content: `Click **Custom Data** in the sidebar to upload any CSV file.

The system will:
1. Parse the file and load it into an isolated in-memory SQLite table
2. Extract the schema (column names and types)
3. Show a preview of the first 5 rows
4. Create a unique session ID for your upload

You can then click **Chat with this file** to open a conversational session scoped to your CSV, or **One-shot Query** to ask a single question.

Your uploaded data is stored in memory only and is not persisted to disk. Sessions are cleared when the backend restarts.`,
  },
];

function Section({ section }) {
  const [open, setOpen] = useState(false);

  const renderContent = (text) => {
    return text.split("\n").map((line, i) => {
      if (line.startsWith("**") && line.endsWith("**")) {
        return (
          <p key={i} className="font-bold text-white text-sm mt-4 mb-1 first:mt-0">
            {line.replace(/\*\*/g, "")}
          </p>
        );
      }
      if (line.includes("**")) {
        const parts = line.split(/\*\*(.*?)\*\*/g);
        return (
          <p key={i} className="text-zinc-400 text-sm leading-relaxed mb-1">
            {parts.map((part, j) =>
              j % 2 === 1 ? (
                <strong key={j} className="text-zinc-200 font-semibold">
                  {part}
                </strong>
              ) : (
                part
              )
            )}
          </p>
        );
      }
      if (line.startsWith("```")) return null;
      if (line.startsWith("1.") || line.startsWith("2.") || line.startsWith("3.") || line.startsWith("4.")) {
        return (
          <p key={i} className="text-zinc-400 text-sm leading-relaxed ml-2 mb-1 flex gap-2">
            <span className="text-violet-400 font-bold shrink-0">{line.split(".")[0]}.</span>
            <span>{line.slice(line.indexOf(".") + 2)}</span>
          </p>
        );
      }
      if (line.startsWith("`") && line.includes("bash")) return null;
      if (line.match(/^\s*cd |^\s*pip |^\s*npm |^\s*uvicorn /)) {
        return (
          <code
            key={i}
            className="block bg-[#0d0520] border border-white/5 rounded-lg px-4 py-2 text-xs font-mono text-violet-300 mb-1"
          >
            {line.trim()}
          </code>
        );
      }
      if (!line.trim()) return <div key={i} className="h-2" />;
      return (
        <p key={i} className="text-zinc-400 text-sm leading-relaxed">
          {line}
        </p>
      );
    });
  };

  return (
    <div className="border border-white/5 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-6 py-4 bg-white/2 hover:bg-white/4 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-violet-500/15 flex items-center justify-center">
            <Icon icon={section.icon} className="text-violet-400" width={16} />
          </div>
          <span className="text-white font-bold text-sm">{section.title}</span>
        </div>
        <Icon
          icon={open ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
          className="text-zinc-600"
          width={16}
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
            <div className="px-6 py-5 border-t border-white/5 space-y-1">
              {renderContent(section.content)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Documentation() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">Documentation</h1>
          <p className="text-zinc-500 text-sm">
            Everything you need to understand, configure, and extend Talk2Data.
          </p>
        </div>

        <div className="space-y-3">
          {sections.map((s) => (
            <Section key={s.id} section={s} />
          ))}
        </div>

        <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <Icon icon="solar:github-bold-duotone" className="text-violet-400" width={20} />
            <p className="text-violet-300 font-bold text-sm">Open Source</p>
          </div>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Talk2Data is open source. Contributions, issues, and feedback are welcome on GitHub.
          </p>
          <a
            href="https://github.com/aanshik-dev/TalkToData"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 text-xs font-bold transition-colors"
          >
            <Icon icon="solar:arrow-right-up-bold" width={12} />
            View on GitHub
          </a>
        </div>
      </div>
    </div>
  );
}
