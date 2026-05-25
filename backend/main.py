import os
import json
import sqlite3
import re
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx

app = FastAPI(title="MiMo Journal", description="AI Journal powered by MiMo V2.5")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.getenv("DATABASE_PATH", "journal.db")
API_KEY = os.getenv("MIMO_API_KEY", "")
BASE_URL = os.getenv("MIMO_BASE_URL", "https://token-plan-sgp.xiaomimimo.com/v1")
MODEL = os.getenv("MIMO_MODEL", "mimo-v2.5-pro")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            content TEXT NOT NULL,
            mood TEXT,
            tags TEXT,
            ai_insight TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    """)
    conn.close()

async def call_mimo(prompt: str, max_tokens: int = 1500) -> str:
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            f"{BASE_URL}/chat/completions",
            headers={"Authorization": f"Bearer {API_KEY}", "Content-Type": "application/json"},
            json={"model": MODEL, "messages": [{"role": "user", "content": prompt}], "temperature": 0.7, "max_tokens": max_tokens},
        )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"]

def extract_json(text: str):
    match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if match: text = match.group(1).strip()
    try: return json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{"); end = text.rfind("}")
        if start != -1 and end > start: return json.loads(text[start:end + 1])
        start = text.find("["); end = text.rfind("]")
        if start != -1 and end > start: return json.loads(text[start:end + 1])
        raise

@app.on_event("startup")
async def startup(): init_db()
@app.get("/api/health")
async def health(): return {"status": "ok"}

class JournalEntry(BaseModel):
    content: str
    date: str = ""

class MoodCheck(BaseModel):
    text: str

@app.post("/api/journal/write")
async def write_entry(entry: JournalEntry):
    date = entry.date or datetime.now().strftime("%Y-%m-%d")
    prompt = f"""You are MiMo Journal, an empathetic AI journal companion. Analyze this journal entry and provide insight.

Journal entry:
{entry.content}

Return a JSON object with:
- "mood": detected mood (happy, sad, anxious, excited, calm, frustrated, grateful, nostalgic, motivated, tired)
- "mood_score": 0-100 (0=very negative, 100=very positive)
- "tags": array of 3-5 topic tags
- "summary": one sentence summary of the entry
- "insight": 2-3 sentence empathetic reflection
- "prompt_reflection": a thoughtful question to deepen self-reflection
- "affirmation": a short positive affirmation based on the entry

Return ONLY the JSON."""

    try:
        ai_result = await call_mimo(prompt)
        data = extract_json(ai_result)

        db = get_db()
        db.execute("INSERT INTO entries (date, content, mood, tags, ai_insight) VALUES (?, ?, ?, ?, ?)",
                   (date, entry.content, data.get("mood", ""), json.dumps(data.get("tags", [])), ai_result))
        db.commit()
        db.close()

        return {"status": "success", "entry": {"date": date, "content": entry.content}, "ai": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/journal/entries")
async def get_entries(limit: int = 30):
    db = get_db()
    rows = db.execute("SELECT * FROM entries ORDER BY created_at DESC LIMIT ?", (limit,)).fetchall()
    db.close()
    result = []
    for r in rows:
        d = dict(r)
        try: d["tags"] = json.loads(d.get("tags", "[]"))
        except: d["tags"] = []
        try: d["ai_insight"] = json.loads(d.get("ai_insight", "{}"))
        except: d["ai_insight"] = {}
        result.append(d)
    return {"entries": result}

@app.delete("/api/journal/entries/{entry_id}")
async def delete_entry(entry_id: int):
    db = get_db()
    db.execute("DELETE FROM entries WHERE id = ?", (entry_id,))
    db.commit()
    db.close()
    return {"status": "success"}

@app.get("/api/journal/streak")
async def get_streak():
    db = get_db()
    rows = db.execute("SELECT DISTINCT date FROM entries ORDER BY date DESC").fetchall()
    db.close()
    dates = [r["date"] for r in rows]
    streak = 0
    today = datetime.now().strftime("%Y-%m-%d")
    check = today
    for d in dates:
        if d == check:
            streak += 1
            from datetime import timedelta, datetime as dt
            check = (dt.strptime(check, "%Y-%m-%d") - timedelta(days=1)).strftime("%Y-%m-%d")
        elif d < check:
            break
    return {"streak": streak, "total_entries": len(dates), "last_entry": dates[0] if dates else None}

@app.post("/api/journal/mood-check")
async def mood_check(req: MoodCheck):
    prompt = f"""You are MiMo Journal. Quick mood check on this text:

{req.text}

Return a JSON object with:
- "mood": detected mood
- "mood_score": 0-100
- "energy": "low" | "medium" | "high"
- "suggestion": one actionable suggestion to improve or maintain mood

Return ONLY the JSON."""
    try:
        result = await call_mimo(prompt)
        data = extract_json(result)
        return {"status": "success", "mood": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/journal/weekly-summary")
async def weekly_summary():
    db = get_db()
    rows = db.execute("SELECT content, mood, tags, date FROM entries ORDER BY created_at DESC LIMIT 7").fetchall()
    db.close()
    if not rows:
        raise HTTPException(status_code=400, detail="No entries found")

    entries_text = "
".join([f"[{r['date']}] {r['content'][:200]}" for r in rows])
    prompt = f"""You are MiMo Journal. Summarize this week's journal entries:

{entries_text}

Return a JSON object with:
- "week_overview": 2-3 sentence summary of the week
- "dominant_mood": most frequent mood
- "mood_trend": "improving" | "stable" | "declining"
- "themes": array of recurring themes
- "highlight": best moment of the week
- "growth_area": area for personal growth
- "next_week_intention": suggested intention for next week

Return ONLY the JSON."""
    try:
        result = await call_mimo(prompt)
        data = extract_json(result)
        return {"status": "success", "summary": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/journal/prompt")
async def get_prompt():
    prompt = """You are MiMo Journal. Generate a thoughtful journal prompt.

Return a JSON object with:
- "prompt": the journal prompt question
- "category": "gratitude" | "reflection" | "goals" | "creativity" | "self-care" | "relationships"
- "follow_up": a follow-up question to go deeper

Return ONLY the JSON."""
    try:
        result = await call_mimo(prompt)
        data = extract_json(result)
        return {"status": "success", "prompt": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
