# LifeLens AI 🧠

> An AI-powered personal life analytics system. Log your daily habits, and LifeLens uses Machine Learning to uncover patterns, predict your output, and surface actionable insights.

---

## ✨ Features

| Feature | Status |
|---|---|
| Daily entry logging (sleep, steps, productivity, spend…) | ✅ Phase 1 |
| Life Score — transparent weighted composite (0–100) | ✅ Phase 1 |
| CSV bulk import | ✅ Phase 1 |
| Redis response caching | ✅ Phase 1 |
| **K-Means clustering** → behavioural archetypes | ✅ Phase 2 |
| **Random Forest** → next-day productivity prediction | ✅ Phase 2 |
| **Isolation Forest** → anomaly detection | ✅ Phase 2 |
| **ARIMA** → 7-day trend forecasting | ✅ Phase 2 |
| **Pearson correlation** → "sleep predicts mood" insights | ✅ Phase 2 |
| 18-rule Insight Engine → prioritised actionable alerts | ✅ Phase 2 |
| Celery async ML pipeline | ✅ Phase 2 |
| LSTM deep learning upgrade | 🔜 Phase 3 |
| Claude API natural language coaching | 🔜 Phase 3 |
| PDF weekly report export | 🔜 Phase 3 |

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| API | FastAPI 0.111 + Python 3.12 |
| Database | PostgreSQL 16 (async SQLAlchemy 2) |
| Migrations | Alembic |
| ML | scikit-learn, statsmodels, scipy |
| Task Queue | Celery + Redis |
| Cache | Redis |
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS v3 |
| Charts | Recharts |
| State | Zustand + TanStack Query |
| Containers | Docker + Docker Compose |

---

## 🚀 Quick Start

### Prerequisites

- Docker + Docker Compose
- Node.js 20+ (for local frontend dev without Docker)
- Python 3.12+ (for local backend dev without Docker)

### 1. Clone & Configure

```bash
git clone <repo-url>
cd LifeLens-AI
cp .env.example .env
# Edit .env if needed — defaults work out of the box
```

### 2. Start All Services (Docker)

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| API Docs (Swagger) | http://localhost:8000/docs |
| Frontend | http://localhost:5173 |
| API Health | http://localhost:8000/health |

### 3. Run Without Docker (Local Dev)

**Backend:**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Celery Worker (separate terminal):**
```bash
cd backend
celery -A app.tasks.celery_app.celery_app worker --loglevel=info
```

---

## 📊 Life Score Formula

```
Life Score = (Sleep × 0.30) + (Productivity × 0.25) + (Health × 0.25) + (Finance × 0.20) ± Mood Adjustment
```

Where each component is normalised 0–100:

| Component | Formula |
|---|---|
| Sleep | `min(hours/8, 1.0) × (quality/5) × 100` |
| Productivity | `min(deep_work/8, 1.0) × 90 + tasks_bonus` |
| Health | `min(steps/10000, 1.0) × 100` |
| Finance | `max(0, 100 - (spend_ratio - 1) × 50)` |
| Mood | `(mood_score - 5) / 5 × 5` (±5 points) |

---

## 📁 Project Structure

```
LifeLens-AI/
├── backend/
│   ├── app/
│   │   ├── cache/          # Redis client
│   │   ├── ml/             # 5 ML models + insight engine
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── routers/        # FastAPI route handlers
│   │   ├── schemas/        # Pydantic schemas
│   │   ├── services/       # Business logic
│   │   ├── tasks/          # Celery tasks
│   │   ├── utils/          # JWT, date utils
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── migrations/         # Alembic
│   ├── models/             # Saved ML model files (.joblib)
│   ├── notebooks/          # Sample data CSV
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/            # Axios API layer
│       ├── components/     # React components
│       ├── hooks/          # TanStack Query hooks
│       ├── pages/          # Route pages
│       ├── store/          # Zustand state
│       └── types/          # TypeScript types
├── docker-compose.yml
└── .env
```

---

## 🧪 Running Tests

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```

---

## 📤 Importing Historical Data

Use the sample CSV to seed 30 days of data immediately:

```bash
# Via API (after registering & logging in):
curl -X POST http://localhost:8000/api/entries/upload-csv \
  -H "Authorization: Bearer <token>" \
  -F "file=@backend/notebooks/sample_data.csv"
```

Or use the **Import from CSV** button in the app's entry form.

---

## 🔐 Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql+asyncpg://...` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379/0` |
| `SECRET_KEY` | JWT signing key (change this!) | — |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiry | `10080` (7 days) |
| `VITE_API_URL` | Backend URL for frontend | `http://localhost:8000` |

---

## 📈 ML Pipeline Flow

```
New Entry Submitted
        │
        ▼
Sync: Feature Engineering + Life Score
  (sleep_score, productivity_score, rolling averages, lagged features)
        │
        ▼ (async Celery task)
┌───────────────────────────────────────┐
│  1. K-Means Clustering                │
│     → Deep Work / Distracted / …      │
│  2. Random Forest Regression           │
│     → Tomorrow's productivity %        │
│  3. Isolation Forest Anomaly           │
│     → Anomaly score + feature details  │
│  4. ARIMA Trend Forecast               │
│     → 7-day sleep/productivity trend   │
│  5. Pearson Correlations               │
│     → "Sleep predicts your mood"       │
│  6. Insight Engine (18 rules)           │
│     → Prioritised alerts to DB         │
└───────────────────────────────────────┘
        │
        ▼
Redis Cache Invalidated → Dashboard refreshed
```

---

*Built as a full-stack AI system demonstrating multi-model ML pipelines, async task orchestration, and modern React dashboards.*
