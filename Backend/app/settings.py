"""
Configuration constants for Talk2Data backend.
"""
import os

# ── Model settings ─────────────────────────────────────────────────────────
# GROQ_MODEL = "llama-3.1-8b-instant"
GROQ_MODEL = "llama-3.3-70b-versatile"
GROQ_TEMPERATURE_SQL = 0          # deterministic SQL every time
GROQ_TEMPERATURE_INSIGHTS = 0.1   # slight creativity for summaries

# ── Query settings ─────────────────────────────────────────────────────────
MAX_ROWS_DEFAULT = 300
MAX_SAMPLE_ROWS_INSIGHTS = 15
MAX_SQL_RETRY_ATTEMPTS = 2        # auto-fix attempts on SQL error

# ── Paths ──────────────────────────────────────────────────────────────────
DATABASE_FOLDER = os.path.join(os.getcwd(), "Database")