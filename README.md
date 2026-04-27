# InsightForge: Talk to Data

> **Ask questions in plain English. Get verified, explainable answers from your data. No SQL. No dashboards. No waiting.**

---

## Live Demo

**Link** : [Insight Forge - Talk to Data](https://insight-forge-t2d.vercel.app/)

> NOTE : _The backend is hosted on `Render.com` under free tier, so first query response might take 30 - 50 seconds, as their server goes to sleep mode after 15 min of inactivity. We appreciate your patience!_

---

## The Problem

Data is everywhere. Insight is not.

Business users, analysts, and managers sit on top of rich datasets every day — but they still can't answer their own questions without raising a ticket, waiting for a developer, or wrestling with tools that require SQL knowledge they don't have.

The result: delayed decisions, frustrated teams, and data that quietly collects dust.

| Problem                      | Reality                                                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Too many steps**           | BI tools require filters, date pickers, drill-downs, and exports — none of which map to how humans actually think |
| **No trust in the output**   | Numbers appear without explanation. Users don't know which metric was used, what was included, or why             |
| **Requires technical skill** | SQL, Python, pivot tables — any of these become a barrier the moment a non-technical user hits a wall             |

InsightForge removes all three barriers.

---

## What InsightForge Does

InsightForge is a **multi-agent, natural language analytics system**. A user types a question like:

> _Compare profits of different months._

InsightForge responds with:

- A direct plain-English answer with the key number
- Specific insights drawn from the actual data
- A chart (bar, line, or pie — automatically chosen based on data shape)
- The exact SQL that was run, so every answer is fully auditable
- The metric basis used for any ranking (e.g. "ranked by total revenue")

No dashboards. No filters. No SQL. One text box.

---

## Target Users

- Business analysts and operations teams who need data answers without writing SQL
- Branch managers and relationship managers tracking customer, account, and ticket metrics
- Non-technical founders and SMB owners who want to query their own CSV data instantly

---

## Architecture — 4-Agent Pipeline

Instead of one LLM call (question in, SQL out), InsightForge uses a four-agent pipeline where each agent has a single, bounded responsibility:

```
        User Question
             │
             ▼
┌─────────────────────────────┐
│                             │
│  Agent 1 — Table Selector   │  Reads the schema. Returns only the
│                             │  relevant table names. Never touches SQL.
└────────────┬────────────────┘
             │  relevant_tables: "customers, accounts, transactions"
             ▼
┌─────────────────────────────┐
│                             │  Writes one precise SQLite query using
│   Agent 2 — SQL Generator   │  only the relevant tables, schema rules,
│                             │  and metric definitions.
└────────────┬────────────────┘
             │  raw SQL
             ▼
┌─────────────────────────────┐
│                             │  Runs the SQL against in-memory SQLite.
│  Agent 3 — Execution Engine │  On failure: auto-corrects and retries
│                             │  (up to 2 attempts with LLM fix).
└────────────┬────────────────┘
             │  data rows
             ▼
┌─────────────────────────────┐
│                             │  Converts raw rows into a plain-English
│ Agent 4 — Insight Generator │  summary, specific insights, chart type,
│                             │  and ranking basis if applicable.
└────────────┬────────────────┘
             │
             ▼
     Structured Response
  (summary · insights · chart · SQL · basis)
```

**Why not one LLM call?**
A single call conflates structured query generation with natural language explanation — with no validation between them. Separating concerns means each agent can be prompted, tested, and improved independently. The Table Selector reduces noise so the SQL Generator does not reason over irrelevant tables. The Execution Engine validates the SQL before anything is shown to the user.

**Why only relevant tables are passed to Agent 2:**
The full schema is never sent to the SQL Generator wholesale. Agent 1 first identifies which tables are actually needed, and only those are passed forward. This keeps the context tight, reduces hallucination of irrelevant columns, and makes the system more accurate as the database grows.

### Meta Data Question Detection

Questions about the database structure itself — _"what tables exist?"_, _"what columns does X have?"_ — are detected automatically and answered directly without generating any SQL. The response is specific and clear rather than vague or evasive.

### Conversation Memory

InsightForge maintains session-based conversation history. Follow-up questions like _"now filter that by Platinum customers"_ or _"compare with last month"_ work correctly because each agent receives the prior 3 exchanges as context. History is stored server-side (last 10 exchanges, 20 messages) and can be cleared at any time.

### Transparent Ranking

For any question with an ambiguous ranking ("top customer", "best region") the system always states the metric used in the `basis` field — e.g. _"Ranked by cumulative order value (total revenue)"_. Users are never left wondering why a number appeared.

---

## Project Structure

```
TALKTODATA/
├── Backend/
│   ├── app/
│   │   ├── agents.py               # Multi-agent logic (core AI pipeline)
│   │   ├── main.py                 # FastAPI app & API endpoints
│   │   ├── prompts.py              # Prompt engineering logic
│   │   └── settings.py             # Configuration & environment handling
│   │
│   ├── Database/
│   │   ├── accounts.csv            # Account-level data
│   │   ├── customers.csv           # Customer demographics
│   │   ├── transactions.csv        # Financial transactions
│   │   ├── support_tickets.csv     # Customer support records
│   │   └── schema.md               # Database schema definition
│   │
│   ├── .env.example                # Example env template
│   └── requirements.txt            # Python dependencies
│
├── Frontend/
│   ├── public/                     # Static assets
│   │
│   ├── src/
│   │   ├── Components/
│   │   │   ├── APIReference.jsx    # API documentation UI
│   │   │   ├── DataDisplay.jsx     # Displays query results & insights
│   │   │   ├── Documentation.jsx   # Project documentation UI
│   │   │   ├── QueryInterface.jsx  # Input box & query handling
│   │   │   └── Sidebar.jsx         # Sidebar navigation
│   │   │
│   │   ├── context/
│   │   │   └── SessionContext.jsx  # Manages session state
│   │   │
│   │   ├── hooks/
│   │   │   └── useHistory.js       # Query history management
│   │   │
│   │   ├── Pages/
│   │   │   ├── Chat.jsx            # Main chat interface
│   │   │   ├── History.jsx         # Query history page
│   │   │   ├── Home.jsx            # Landing page
│   │   │   └── Upload.jsx          # Dataset upload UI
│   │   │
│   │   ├── services/
│   │   │   └── api.js              # API communication layer
│   │   │
│   │   ├── App.jsx                 # Root component
│   │   ├── index.css               # Global styles (Tailwind)
│   │   └── main.jsx                # React entry point
│   │
│   ├── .gitignore                  # Git ignore rules
│   ├── eslint.config.js            # ESLint configuration
│   ├── index.html                  # HTML template
│   ├── package.json                # Project dependencies
│   ├── package-lock.json           # Lock file
│   └── vite.config.js              # Vite configuration
│
├── .gitignore                      # Root git ignore
└── README.md                       # Main project documentation
```

---

## Setup

### Prerequisites

- Python 3.11+
- Node.js 18+
- A free Groq API key → [https://console.groq.com](https://console.groq.com)

---

### Step 1 — Clone the repository

```bash
git clone https://github.com/aanshik-dev/Insight-Forge_Talk2Data.git
cd Insight-Forge_Talk2Data
```

---

### Step 2 — Backend setup

```bash
cd Backend

# Create and activate a virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure your API key
cp .env.example .env
# Open .env and add: GROQ_API_KEY=gsk_your_key_here


# Start the server
uvicorn app.main:app --reload --port 8000
```

You should see the server confirm each CSV loaded and list all detected tables.

---

### Step 3 — Frontend setup

Open a new terminal:

```bash
cd Frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Custom CSV Upload

Non-technical users can upload their own CSV files from the **Custom Data** page in the sidebar — no SQL, no schema knowledge required. The system:

1. Accepts the CSV via drag-and-drop or file picker
2. Automatically extracts the schema (table name, column names, types)
3. Shows a preview of the first 5 rows and the full column list
4. Creates an isolated in-memory session scoped to that file
5. Routes to either one-shot query mode or full conversational chat
6. uploading custom data and chating with that, will land in chat section where in the top there is a source toggling section to let user decide whether he wants to chat with our database or his own custom one.

> _Note: Each uploaded file is completely isolated from the default database and from other uploads. Data is held in memory for the session only and is not written to disk._

<img src="images/customdata.png" width="600" alt="Demo" /><br>

---

## Usage Examples

### ✅ Basic question

```
What is the total salary income by region?
```

Returns a bar chart of revenue per region with exact INR figures.

---

### ✅ Trend analysis

```
Show me monthly spending trends for the last 6 months
```

Returns a line chart of spend over time, with a caveat flagging December's seasonal uplift if December is included.

<img src="images/query1.png" width="600" alt="Demo" /><br>

---

### ✅ Anomaly detection

```
Are there any suspicious high-value entertainment transactions at unusual hours?
```

Returns the injected anomalous transactions.

<img src="images/suspicious.png" width="600" alt="Demo" /><br>

---

### ✅ Compliance and risk

```
Which customers with frozen accounts have raised negative sentiment support tickets?
```

Returns a cross-table result joining customers, accounts, and support_tickets — with a note that all negative sentiment tickets are structurally linked to Frozen or Under Review accounts.

---

## Tuning Agent Behavior

All prompts are in `backend/app/prompts.py`. Edit them freely without touching any logic:

| Prompt constant            | What it controls                                           |
| -------------------------- | ---------------------------------------------------------- |
| `TABLE_SELECTOR_PROMPT`    | How the agent identifies relevant tables                   |
| `SQL_GENERATOR_PROMPT`     | SQL style, row limits, ranking rules, aliases              |
| `INSIGHT_GENERATOR_PROMPT` | Summary tone, insight format, chart selection, basis field |
| `META_RESPONSE_PROMPT`     | How schema/structure questions are answered                |
| `SQL_FIX_PROMPT`           | Template used for automatic error correction               |

Model and execution settings are in `backend/app/settings.py`:

```python
GROQ_MODEL = "llama-3.3-70b-versatile"  # Change model here
MAX_ROWS_DEFAULT = 300                    # Default row limit per query
MAX_SAMPLE_ROWS_INSIGHTS = 15            # Rows sent to insight agent
MAX_SQL_RETRY_ATTEMPTS = 2               # Auto-fix retries on SQL failure
```

Frontend API base URL is in `frontend/src/services/api.js`:

```js
const BASE_URL = "http://localhost:8000"; // Change for production deployment
```

---

## API Reference

| Method | Path                 | Description                              |
| ------ | -------------------- | ---------------------------------------- |
| `POST` | `/api/analyze`       | Run a natural language query             |
| `POST` | `/api/upload-csv`    | Upload a CSV file, returns `session_id`  |
| `GET`  | `/api/schema`        | Get schema for a session                 |
| `POST` | `/api/clear-history` | Clear conversation history for a session |
| `GET`  | `/api/health`        | Health check and active session list     |
| `GET`  | `/api/sessions`      | List all active sessions with metadata   |

**Request body — `/api/analyze`:**

```json
{
  "query": "Who are the top 5 customers by revenue?",
  "session_id": "default",
  "conversation_history": []
}
```

**Response shape:**

```json
{
  "data": [...],
  "columns": ["customer_name", "total_revenue"],
  "sql": "SELECT customer_name, SUM(amount) AS total_revenue ...",
  "relevant_tables": "customers, orders",
  "insights": {
    "summary": "Alice Chen is the top customer with ₹2.4M in total revenue.",
    "insights": ["Top 5 customers account for 41% of all revenue", "..."],
    "chartType": "bar",
    "chartConfig": { "xAxis": "customer_name", "yAxis": "total_revenue" },
    "basis": "Ranked by cumulative order value across all transactions"
  },
  "is_meta": false
}
```

**Quick test:**

```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"query": "Top 5 customers by revenue?"}'
```

See the in-app **API Reference** page for full endpoint documentation.

---

## Tech Stack

| Layer            | Technology                | Purpose                              |
| ---------------- | ------------------------- | ------------------------------------ |
| Backend language | Python 3.11+              | Core application logic               |
| API framework    | FastAPI                   | REST API with async support          |
| Database         | SQLite (in-memory)        | Zero-dependency query execution      |
| Data loading     | Pandas                    | CSV ingestion into SQLite            |
| LLM provider     | Groq (free tier)          | Fast LLM inference                   |
| LLM model        | `llama-3.3-70b-versatile` | SQL generation and insight synthesis |
| Environment      | python-dotenv             | API key management                   |
| Frontend         | React 18 + Vite           | UI framework and build               |
| Routing          | React Router DOM          | Client-side navigation               |
| Styling          | Tailwind CSS              | Utility-first CSS                    |
| Charts           | Recharts                  | Bar, line, pie chart rendering       |
| Animation        | Framer Motion             | Page and component transitions       |
| Icons            | Iconify (Solar pack)      | Icon library                         |

---

## Features

| Feature                | Description                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------ |
| Natural language → SQL | 4-agent pipeline: table selection → SQL generation → execution → insight             |
| Meta question handling | "What tables exist?" answered directly — no SQL generated                            |
| SQL auto-fix + retry   | Failed queries automatically corrected by LLM and retried (up to 2x)                 |
| Conversational chat    | Multi-turn context across up to 3 prior exchanges                                    |
| Custom CSV upload      | Upload any CSV; schema extracted automatically — no technical knowledge required     |
| Auto visualization     | Bar (comparisons), line (trends), pie (proportions ≤ 8 slices), none (single values) |
| SQL transparency       | Generated SQL hidden by default, available via collapsible dropdown                  |
| Local query history    | Last 50 queries stored in browser localStorage                                       |
| Session isolation      | Default database and uploaded CSVs are fully separate sessions                       |
| Collapsible sidebar    | Navigation across Home, Chat, Upload, History, Docs, API Reference                   |
| Suggesting Question    | Surfacing example questions on load to guide new users                               |

---

## Limitations

- **In-memory only** — the SQLite database and all session state reset on server restart. Sessions are not persisted to disk.
- **Single-process sessions** — multiple Uvicorn workers would have separate session stores. For production, use a shared store such as Redis.
- **No authentication**
- **Single dataset by default** — the default session loads all CSVs from `Database/`. To use a different dataset permanently, replace those CSVs and restart the server. For temporary use, the CSV upload feature handles this without any code change.

---

## Future Improvements

- Voice Input : Accept spoken question and narrate summaries back.
- Export : Download result as CSV or the chart as png directly from UI.

---

## Open Source Compliance

- This project is submitted under Apache License 2.0 in accordance with the NatWest Group hackathon term

- All commits are signed off in compliance with the Developer Certificate of Origin (DCO):

- git commit -s -m "your commit message"
  All libraries used are open-source and Apache 2.0 / MIT compatible:

- FastAPI (MIT), Uvicorn (BSD), Pandas (BSD), Groq Python SDK (Apache 2.0)
  React (MIT), Vite (MIT), Tailwind CSS (MIT), React Router (MIT), Iconify (MIT)
  No proprietary data, confidential company information, or real PII is included in this repository.

---

## References

- [FastAPI Documentation](https://fastapi.tiangolo.com)
- [Groq API Documentation](https://console.groq.com/docs)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [React Documentation](https://react.dev)
- [Recharts Documentation](https://recharts.org)
- [Framer Motion Documentation](https://www.framer.com/motion)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Iconify — Solar Icon Pack](https://icon-sets.iconify.design/solar)
- [Pandas Documentation](https://pandas.pydata.org/docs)
- [Vite Documentation](https://vitejs.dev)

---

_Built for the NatWest Group — Code for Purpose India Hackathon._
