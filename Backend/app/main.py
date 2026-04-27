"""
Talk2Data API — FastAPI backend.

Key changes vs. v1:
  • data_dictionary is NEVER loaded into SQLite. It is parsed from CSV and
    injected into the schema string as plain-text domain rules so the SQL
    generator always has full context without being able to query the table.
  • Insight generator receives column names for chart-config validation.
  • Session history is maintained server-side; clients may also send history.
  • All business logic lives in agents.py / prompts.py.
"""

import io
import json
import os
import sqlite3
import uuid
from typing import Optional

import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .agents import AgentManager, _is_meta_question
from .settings import DATABASE_FOLDER

load_dotenv()

app = FastAPI(title="Talk2Data API", version="3.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Globals ──────────────────────────────────────────────────────────────────
shared_conn = sqlite3.connect(":memory:", check_same_thread=False)
agent_manager = AgentManager()

# session_id → {"conn", "schema", "schema_summary", "history", "source"}
sessions: dict[str, dict] = {}
DEFAULT_SESSION = "default"


# ─────────────────────────────────────────────────────────────────────────────
# Schema builder
# ─────────────────────────────────────────────────────────────────────────────

def _load_data_dictionary_as_text(folder: str) -> str:
    """
    Read data_dictionary.csv and return it as a plain-text block to embed
    in the schema prompt.  Returns empty string if file not found.
    """
    path = os.path.join(folder, "data_dictionary.csv")
    if not os.path.exists(path):
        return ""
    try:
        df = pd.read_csv(path)
        lines = ["DATA DICTIONARY (metric definitions — do NOT query this as a table):"]
        for _, row in df.iterrows():
            lines.append(
                f"  • {row.get('metric_name','')}: {row.get('description','')} "
                f"| formula: {row.get('formula_definition','')} "
                f"| notes: {row.get('notes','')}"
            )
        return "\n".join(lines)
    except Exception as exc:
        print(f"[DataDictionary] Could not load: {exc}")
        return ""


def build_schema_from_conn(
    conn: sqlite3.Connection,
    data_dict_text: str = "",
) -> tuple[str, str]:
    """
    Returns:
      schema_str       — full context string injected into LLM prompts
      schema_summary   — short human-readable table list for meta questions
    """
    cursor = conn.cursor()
    # Exclude data_dictionary — it must never appear as a queryable table
    cursor.execute(
        "SELECT name FROM sqlite_master WHERE type='table' "
        "AND name NOT IN ('data_dictionary');"
    )
    tables = [row[0] for row in cursor.fetchall()]

    schema_parts: list[str] = []
    summary_parts: list[str] = []

    # ── Table + column listing ──
    schema_parts.append("DATABASE TABLES:")
    for table in tables:
        cursor.execute(f"PRAGMA table_info({table})")
        cols = cursor.fetchall()
        col_strs = [f"{col[1]} ({col[2]})" for col in cols]
        schema_parts.append(f"  {table}: {', '.join(col_strs)}")
        summary_parts.append(
            f"• {table} ({len(cols)} columns: {', '.join(c[1] for c in cols)})"
        )

    # ── Domain rules (always present) ──
    schema_parts.append("""
DOMAIN RULES (follow strictly):
  • amount is always positive; use category to decide direction:
      category = 'Salary'  → income / revenue
      all other categories → expenditure / spend
  • "Best customer by revenue" = highest SUM(amount) WHERE category = 'Salary'
  • segment values (pre-assigned, never derive): Platinum, Gold, Silver
  • status values: Active, Frozen, Under Review
  • account type values: Savings, Checking, Credit Card
  • Anomalous transactions: category='Entertainment' AND amount > 8000
    AND strftime('%H', datetime) = '03'
  • resolution_time unit = hours (range 1-120)
  • ~22% of support_tickets have NULL account_id → always LEFT JOIN support_tickets
  • JOIN path: customers → accounts → transactions (never skip the bridge)
  • Do NOT query the data_dictionary table — it is metadata only
""")

    # ── Data dictionary (metric definitions) ──
    if data_dict_text:
        schema_parts.append(data_dict_text)

    return "\n".join(schema_parts), "\n".join(summary_parts)


# ─────────────────────────────────────────────────────────────────────────────
# Default DB initialisation
# ─────────────────────────────────────────────────────────────────────────────

def init_default_database() -> str:
    dataset_path = DATABASE_FOLDER
    print(f"🔍 Loading CSVs from: {dataset_path}")

    if not os.path.exists(dataset_path):
        print(f"❌ Database folder not found at {dataset_path}")
        sessions[DEFAULT_SESSION] = {
            "conn": shared_conn,
            "schema": "No database loaded.",
            "schema_summary": "No database loaded.",
            "history": [],
            "source": "default",
        }
        return "No database loaded."

    data_dict_text = _load_data_dictionary_as_text(dataset_path)

    for file in os.listdir(dataset_path):
        if not file.endswith(".csv"):
            continue
        table_name = os.path.splitext(file)[0].lower().replace(" ", "_")

        # !! CRITICAL: never load data_dictionary into SQLite !!
        if table_name == "data_dictionary":
            print(f"  ⏭️  Skipping {file} (metadata only — not loaded into DB)")
            continue

        df = pd.read_csv(os.path.join(dataset_path, file))
        df.to_sql(table_name, shared_conn, if_exists="replace", index=False)
        print(f"  ✅ Loaded {file} → {table_name} ({len(df)} rows)")

    schema, summary = build_schema_from_conn(shared_conn, data_dict_text)

    sessions[DEFAULT_SESSION] = {
        "conn": shared_conn,
        "schema": schema,
        "schema_summary": summary,
        "history": [],
        "source": "default",
    }
    print("✅ Default database initialised (data_dictionary excluded from SQLite).")
    return schema


GLOBAL_SCHEMA = init_default_database()


# ─────────────────────────────────────────────────────────────────────────────
# Request models
# ─────────────────────────────────────────────────────────────────────────────

class QueryRequest(BaseModel):
    query: str
    session_id: Optional[str] = DEFAULT_SESSION
    conversation_history: Optional[list[dict]] = []


class ClearHistoryRequest(BaseModel):
    session_id: Optional[str] = DEFAULT_SESSION


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def get_session(session_id: str) -> dict:
    if session_id not in sessions:
        raise HTTPException(
            status_code=404, detail=f"Session '{session_id}' not found."
        )
    return sessions[session_id]


# ─────────────────────────────────────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok", "sessions": list(sessions.keys())}


@app.get("/api/schema")
def get_schema(session_id: str = DEFAULT_SESSION):
    session = get_session(session_id)
    return {"schema": session["schema"], "summary": session["schema_summary"]}


@app.post("/api/analyze")
async def analyze(request: QueryRequest):
    try:
        session_id = request.session_id or DEFAULT_SESSION
        session = get_session(session_id)

        conn = session["conn"]
        schema = session["schema"]
        schema_summary = session["schema_summary"]

        # Prefer client-provided history if supplied, else use server history
        history = request.conversation_history or session.get("history", [])

        query = request.query.strip()

        # ── Meta / schema questions bypass SQL entirely ──────────────────────
        if _is_meta_question(query):
            insights = agent_manager.generate_meta_response(query, schema_summary)
            result = {
                "data": [],
                "columns": [],
                "sql": "",
                "relevant_tables": "__meta__",
                "insights": insights,
                "is_meta": True,
            }

        else:
            # ── Enrich query with conversation context ───────────────────────
            enriched_query = agent_manager.enrich_query_with_history(query, history)

            # ── Agent 1: Table Selector ──────────────────────────────────────
            relevant_tables = agent_manager.select_tables(enriched_query, schema)

            # ── Agent 2: SQL Generator ───────────────────────────────────────
            sql_query = agent_manager.generate_sql(enriched_query, schema, relevant_tables)

            # ── Agent 3: Execute (with auto-fix) ────────────────────────────
            data, columns = agent_manager.execute_sql(sql_query, conn, schema)

            # ── Agent 4: Insight Generator ───────────────────────────────────
            # Pass columns so the agent can validate chart config keys
            insights = agent_manager.generate_insights(
                enriched_query, data, columns, sql_query
            )

            result = {
                "data": data,
                "columns": columns,
                "sql": sql_query,
                "relevant_tables": relevant_tables,
                "insights": insights,
                "is_meta": False,
            }

        # ── Update server-side history ───────────────────────────────────────
        session["history"].append({"role": "user", "content": query})
        session["history"].append(
            {"role": "assistant", "content": result["insights"].get("summary", "")}
        )
        session["history"] = session["history"][-20:]  # keep last 10 exchanges

        return result

    except Exception as exc:
        print(f"[/api/analyze] Unhandled error: {exc}")
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/upload-csv")
async def upload_csv(file: UploadFile = File(...)):
    """Upload a single CSV and return a new isolated session."""
    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))

        session_id = str(uuid.uuid4())
        new_conn = sqlite3.connect(":memory:", check_same_thread=False)

        table_name = (
            os.path.splitext(file.filename or "uploaded")[0]
            .lower()
            .replace(" ", "_")
        )
        df.to_sql(table_name, new_conn, if_exists="replace", index=False)

        schema, summary = build_schema_from_conn(new_conn)

        sessions[session_id] = {
            "conn": new_conn,
            "schema": schema,
            "schema_summary": summary,
            "history": [],
            "source": file.filename,
            "filename": file.filename,
            "row_count": len(df),
            "columns": list(df.columns),
        }

        print(f"✅ Uploaded '{file.filename}' → session {session_id}")

        return {
            "session_id": session_id,
            "table_name": table_name,
            "row_count": len(df),
            "columns": list(df.columns),
            "schema_summary": summary,
            "preview": df.head(5).to_dict(orient="records"),
        }

    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"CSV upload failed: {exc}")


@app.post("/api/clear-history")
def clear_history(request: ClearHistoryRequest):
    sid = request.session_id or DEFAULT_SESSION
    if sid in sessions:
        sessions[sid]["history"] = []
    return {"status": "cleared", "session_id": sid}


@app.get("/api/sessions")
def list_sessions():
    return {
        sid: {
            "source": s.get("source"),
            "filename": s.get("filename"),
            "history_length": len(s.get("history", [])),
        }
        for sid, s in sessions.items()
    }