"""
AgentManager — orchestrates the 4-agent pipeline for Talk2Data.

Pipeline:
  1. TableSelector   → decide which tables are needed
  2. SQLGenerator    → write the SQLite query
  3. ExecutionAgent  → run the query; auto-fix up to MAX_SQL_RETRY_ATTEMPTS times
  4. InsightGenerator → turn rows into a plain-English answer + chart config

Key design decisions:
  • data_dictionary is NEVER loaded into SQLite or queried — it is used only as
    prompt context injected into SQL_GENERATOR_PROMPT via the schema string.
  • The large model (llama-3.3-70b-versatile) is used throughout for consistency.
  • All domain rules live in prompts.py — agents.py has no hard-coded SQL logic.
"""

from __future__ import annotations

import json
import re
import sqlite3
import traceback
from typing import Any

from groq import Groq
import os

from .prompts import (
    TABLE_SELECTOR_PROMPT,
    SQL_GENERATOR_PROMPT,
    SQL_FIX_PROMPT,
    INSIGHT_GENERATOR_PROMPT,
    META_RESPONSE_PROMPT,
)
from .settings import (
    GROQ_MODEL,
    GROQ_TEMPERATURE_SQL,
    GROQ_TEMPERATURE_INSIGHTS,
    MAX_SAMPLE_ROWS_INSIGHTS,
    MAX_SQL_RETRY_ATTEMPTS,
)

# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _strip_sql_fences(text: str) -> str:
    """Remove markdown code fences the LLM sometimes wraps around SQL."""
    text = text.strip()
    text = re.sub(r"^```(?:sql)?[\s]*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"[\s]*```$", "", text)
    return text.strip()


def _is_meta_question(query: str) -> bool:
    """Return True when the user is asking about schema / tables, not data."""
    META_KEYWORDS = [
        "what tables", "list tables", "show tables", "which tables",
        "what databases", "schema", "what columns", "what fields",
        "available data", "what data do you have", "tell me about the database",
        "describe the database", "what information do you have",
    ]
    q = query.lower()
    return any(kw in q for kw in META_KEYWORDS)


def _safe_json_parse(raw: str) -> dict:
    """Strip markdown fences then parse JSON; return fallback dict on failure."""
    cleaned = re.sub(r"^```(?:json)?[\s]*", "", raw.strip(), flags=re.IGNORECASE)
    cleaned = re.sub(r"[\s]*```$", "", cleaned).strip()
    return json.loads(cleaned)


# ─────────────────────────────────────────────────────────────────────────────
# AgentManager
# ─────────────────────────────────────────────────────────────────────────────

class AgentManager:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model = GROQ_MODEL

    # ── LLM call ──────────────────────────────────────────────────────────────
    def _call_llm(
        self,
        prompt: str,
        temperature: float = 0,
        json_mode: bool = False,
    ) -> str:
        kwargs: dict[str, Any] = dict(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
        )
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}
        response = self.client.chat.completions.create(**kwargs)
        return response.choices[0].message.content.strip()

    # ── Agent 1 — Table Selector ───────────────────────────────────────────────
    def select_tables(self, user_query: str, schema: str) -> str:
        """Return a comma-separated list of relevant table names, or '__meta__'."""
        if _is_meta_question(user_query):
            return "__meta__"

        prompt = TABLE_SELECTOR_PROMPT.format(schema=schema, query=user_query)
        try:
            result = self._call_llm(prompt, temperature=GROQ_TEMPERATURE_SQL)
            tables = result.strip().lower()
            # Guard: never let data_dictionary slip into the table list
            tables = ", ".join(
                t.strip() for t in tables.split(",")
                if t.strip() and t.strip() != "data_dictionary"
            )
            print(f"[TableSelector] → {tables}")
            return tables
        except Exception as exc:
            print(f"[TableSelector] Error: {exc}")
            return ""

    # ── Agent 2 — SQL Generator ────────────────────────────────────────────────
    def generate_sql(
        self, user_query: str, schema: str, relevant_tables: str
    ) -> str:
        """Return a raw SQLite query string."""
        prompt = SQL_GENERATOR_PROMPT.format(
            relevant_tables=relevant_tables,
            schema=schema,
            query=user_query,
        )
        sql = self._call_llm(prompt, temperature=GROQ_TEMPERATURE_SQL)
        sql = _strip_sql_fences(sql)
        print(f"[SQLGenerator] →\n{sql}\n")
        return sql

    # ── Agent 3 — Execution (with auto-fix retry) ──────────────────────────────
    def execute_sql(
        self,
        sql: str,
        conn: sqlite3.Connection,
        schema: str = "",
    ) -> tuple[list[dict], list[str]]:
        """
        Execute *sql* against *conn*.  On failure, ask the LLM to fix the SQL
        and retry up to MAX_SQL_RETRY_ATTEMPTS times.

        Returns (rows_as_dicts, column_names).
        Raises RuntimeError if all attempts fail.
        """
        last_error: str = ""
        current_sql = sql

        for attempt in range(MAX_SQL_RETRY_ATTEMPTS + 1):
            try:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                cursor.execute(current_sql)
                rows = cursor.fetchall()
                columns = [desc[0] for desc in (cursor.description or [])]
                result_dicts = [dict(r) for r in rows]
                print(f"[Executor] OK — {len(result_dicts)} rows, cols: {columns}")
                return result_dicts, columns

            except Exception as exc:
                last_error = str(exc)
                print(f"[Executor] Attempt {attempt + 1} failed: {exc}")

                if attempt < MAX_SQL_RETRY_ATTEMPTS and schema:
                    fix_prompt = SQL_FIX_PROMPT.format(
                        sql=current_sql, error=last_error, schema=schema
                    )
                    try:
                        current_sql = _strip_sql_fences(
                            self._call_llm(fix_prompt, temperature=0)
                        )
                        print(f"[Executor] Retrying with fixed SQL:\n{current_sql}\n")
                    except Exception as fix_exc:
                        print(f"[Executor] Fix attempt failed: {fix_exc}")
                        break

        raise RuntimeError(
            f"SQL execution failed after {MAX_SQL_RETRY_ATTEMPTS + 1} attempt(s).\n"
            f"Last SQL:\n{current_sql}\n\nLast error: {last_error}"
        )

    # ── Agent 4 — Insight Generator ────────────────────────────────────────────
    def generate_insights(
        self,
        query: str,
        data: list[dict[str, Any]],
        columns: list[str],
        sql: str = "",
    ) -> dict:
        """
        Convert query results into a structured insight dict:
          summary, insights[], chartType, chartConfig, basis
        """
        total_rows = len(data)

        # Guard: single-row results should never get a bar/line chart
        # (a single bar is visually meaningless and confusing).
        # We pass total_rows to the prompt so the LLM can self-enforce this,
        # but we also post-process to be safe.

        prompt = INSIGHT_GENERATOR_PROMPT.format(
            query=query,
            sql=sql,
            data_sample=json.dumps(data[:MAX_SAMPLE_ROWS_INSIGHTS], indent=2),
            total_rows=total_rows,
            sample_size=min(MAX_SAMPLE_ROWS_INSIGHTS, total_rows),
        )

        try:
            raw = self._call_llm(
                prompt, temperature=GROQ_TEMPERATURE_INSIGHTS, json_mode=True
            )
            result = _safe_json_parse(raw)
        except Exception as exc:
            print(f"[InsightGenerator] Parse error: {exc}")
            result = {
                "summary": "Data retrieved successfully. See the table below.",
                "insights": [],
                "chartType": "none",
                "chartConfig": None,
                "basis": None,
            }

        # ── Post-processing guards ──────────────────────────────────────────
        chart_type = result.get("chartType", "none")

        # 1. Single-row result → force chart off
        if total_rows <= 1 and chart_type in ("bar", "line"):
            result["chartType"] = "none"
            result["chartConfig"] = None

        # 2. Pie chart with too many slices → downgrade to bar
        if chart_type == "pie" and total_rows > 5:
            result["chartType"] = "bar"

        # 3. Validate chartConfig keys exist in the actual columns
        if result.get("chartType") in ("bar", "line") and result.get("chartConfig"):
            cfg = result["chartConfig"]
            x, y = cfg.get("xAxis"), cfg.get("yAxis")
            if x not in columns or y not in columns:
                # Try to auto-correct: first text-like col → xAxis, first numeric → yAxis
                text_cols = [c for c in columns if not _looks_numeric(data, c)]
                num_cols = [c for c in columns if _looks_numeric(data, c)]
                if text_cols and num_cols:
                    result["chartConfig"] = {"xAxis": text_cols[0], "yAxis": num_cols[0]}
                else:
                    result["chartType"] = "none"
                    result["chartConfig"] = None

        # 4. Pie chart: ensure nameKey/valueKey
        if result.get("chartType") == "pie" and result.get("chartConfig"):
            cfg = result["chartConfig"]
            if "nameKey" not in cfg or "valueKey" not in cfg:
                text_cols = [c for c in columns if not _looks_numeric(data, c)]
                num_cols = [c for c in columns if _looks_numeric(data, c)]
                if text_cols and num_cols:
                    result["chartConfig"] = {
                        "nameKey": text_cols[0],
                        "valueKey": num_cols[0],
                    }
                else:
                    result["chartType"] = "none"

        print(f"[InsightGenerator] chartType={result.get('chartType')} | summary={result.get('summary','')[:80]}")
        return result

    # ── Meta Response ──────────────────────────────────────────────────────────
    def generate_meta_response(self, query: str, schema_summary: str) -> dict:
        """Answer questions about the database structure (no SQL needed)."""
        prompt = META_RESPONSE_PROMPT.format(
            schema_summary=schema_summary, query=query
        )
        try:
            answer = self._call_llm(prompt, temperature=0.1)
            return {
                "summary": answer,
                "insights": [],
                "chartType": "none",
                "chartConfig": None,
                "basis": None,
            }
        except Exception as exc:
            print(f"[MetaAgent] Error: {exc}")
            return {
                "summary": "This database contains tables for customers, accounts, transactions, and support tickets.",
                "insights": [],
                "chartType": "none",
                "chartConfig": None,
            }

    # ── Conversation-aware query enrichment ────────────────────────────────────
    def enrich_query_with_history(
        self,
        query: str,
        conversation_history: list[dict],
    ) -> str:
        """
        Prepend recent conversation context to the query so follow-up questions
        (e.g., "show me only the top 3") resolve correctly.

        We inject at most the last 3 exchanges (6 messages) to keep prompts
        from ballooning.
        """
        if not conversation_history:
            return query

        recent = conversation_history[-6:]
        context_lines = []
        for msg in recent:
            role = "User" if msg["role"] == "user" else "Assistant"
            context_lines.append(f"{role}: {msg['content']}")

        context_block = "\n".join(context_lines)
        return (
            f"{query}\n\n"
            f"[Conversation context — use this to resolve pronouns/references]\n"
            f"{context_block}"
        )


# ─────────────────────────────────────────────────────────────────────────────
# Utility
# ─────────────────────────────────────────────────────────────────────────────

def _looks_numeric(data: list[dict], col: str) -> bool:
    """Heuristic: does this column contain mostly numeric values?"""
    if not data:
        return False
    sample = [row.get(col) for row in data[:10] if row.get(col) is not None]
    if not sample:
        return False
    numeric_count = sum(1 for v in sample if isinstance(v, (int, float)))
    return numeric_count / len(sample) >= 0.6