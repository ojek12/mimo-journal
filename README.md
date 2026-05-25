#  MiMo Journal — AI Journal Companion

> Reflect, grow, and understand yourself better with AI-powered journaling powered by **MiMo V2.5**.

##  Features

###  Write & Reflect
- Write journal entries with a clean, distraction-free interface
- AI analyzes your entry and provides empathetic reflection
- Automatic mood detection with scoring (0-100)
- Auto-generated topic tags
- Thoughtful reflection questions to deepen self-awareness
- Personalized affirmations based on your entry

###  Journal Prompts
- AI-generated writing prompts when you need inspiration
- Categories: gratitude, reflection, goals, creativity, self-care, relationships
- Follow-up questions to go deeper

###  Track Your Journey
- View all entries in chronological order
- Writing streak tracker
- Entry count and history

###  Weekly Insights
- AI-generated weekly summary of your journal
- Mood trend analysis (improving, stable, declining)
- Recurring theme detection
- Highlight of the week
- Growth area identification
- Next week's intention setting
- Mood distribution visualization

##  Architecture

```
┌─────────────────────────────────────────────┐
│          Frontend (Next.js + Tailwind)      │
│       Dark rose/pink journal aesthetic       │
├─────────────────────────────────────────────┤
│             Backend (FastAPI)               │
│      Single-file backend, simple & clean    │
├─────────────────────────────────────────────┤
│         MiMo V2.5 Reasoning Engine          │
│   Mood analysis, reflection, summarization  │
├─────────────────────────────────────────────┤
│              SQLite Database                │
│         Journal entries + AI insights       │
└─────────────────────────────────────────────┘
```

##  Quick Start

```bash
git clone https://github.com/your-username/mimo-journal.git
cd mimo-journal
cp .env.example .env
# Edit .env with your MiMo API key

# Backend
cd backend && pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (new terminal)
cd frontend && npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Docker
```bash
docker-compose up --build
```

##  Tech Stack

| Component | Technology |
|-----------|-----------|
| AI Engine | MiMo V2.5 Pro (Xiaomi) |
| Backend | Python 3.11 + FastAPI |
| Database | SQLite |
| Frontend | Next.js 16 + React 19 |
| Styling | Tailwind CSS 3.4 |

##  API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/journal/write` | Write entry + get AI reflection |
| GET | `/api/journal/entries` | List all entries |
| DELETE | `/api/journal/entries/{id}` | Delete entry |
| GET | `/api/journal/streak` | Get writing streak |
| POST | `/api/journal/mood-check` | Quick mood analysis |
| GET | `/api/journal/weekly-summary` | Weekly AI insights |
| GET | `/api/journal/prompt` | Get writing prompt |

##  Powered By

- **MiMo V2.5 Pro** — Xiaomi's advanced reasoning LLM
- Built for the [MiMo Orbit 100T Token Creator Program](https://100t.xiaomimimo.com)

##  License

MIT License
