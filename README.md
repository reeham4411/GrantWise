# GrantWise — Autonomous RFP & Grant Intelligence Agent

> **Backend API** | FastAPI · LangGraph · Supabase · PyMuPDF · Groq

GrantWise is an autonomous AI backend that analyzes RFPs, grants, tenders, and procurement opportunities and recommends **Apply / Reject / Human Review** using a multi-agent LangGraph pipeline.

---

## Architecture

```
Upload PDF ──► Parse Text (PyMuPDF)
                    │
                    ▼
         ┌─── LangGraph Workflow ───┐
         │  1. DocumentExtraction   │
         │  2. OrgIntelligence      │
         │  3. CompatibilityScoring │
         │  4. RiskAnalysis         │
         │  5. Decision             │
         │  6. Escalation           │
         └──────────────────────────┘
                    │
                    ▼
          Supabase (PostgreSQL)
         analysis_results · risks
         required_documents · checklist
                    │
                    ▼
           REST API (/api/v1)
```

---

## Quick Start

### 1. Clone & install

```bash
git clone <repo-url>
cd rfp
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your real keys
```

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (not anon key) |
| `GROQ_API_KEY` | Groq API key (get free at console.groq.com) |
| `LLM_MODEL` | `llama-3.3-70b-versatile` (default) |
| `CORS_ORIGINS` | Comma-separated allowed origins |

### 3. Set up Supabase database

1. Go to **Supabase Dashboard → SQL Editor**
2. Paste and run the contents of `supabase/schema.sql`
3. *(Optional)* Create an `rfp-documents` storage bucket for PDF uploads

### 4. Run the server

```bash
uvicorn app.main:app --reload --port 8000
```

Visit **http://localhost:8000/docs** for the interactive Swagger UI.

---

## API Endpoints

### Organizations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/organizations` | Create org profile |
| `GET` | `/api/v1/organizations` | List all orgs |
| `GET` | `/api/v1/organizations/{id}` | Get one org |
| `PUT` | `/api/v1/organizations/{id}` | Update org |
| `DELETE` | `/api/v1/organizations/{id}` | Delete org |

### Opportunities

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/opportunities/upload` | Upload & parse RFP PDF |
| `POST` | `/api/v1/opportunities/parse/{id}` | Get parsed text + stats |
| `POST` | `/api/v1/opportunities/analyze` | Run full AI workflow |
| `GET` | `/api/v1/opportunities` | List all opportunities |
| `GET` | `/api/v1/opportunities/{id}` | Get opportunity + full analysis |
| `DELETE` | `/api/v1/opportunities/{id}` | Delete opportunity |

---

## Example: Full Workflow

### Step 1 — Create an organization

```bash
curl -X POST http://localhost:8000/api/v1/organizations \
  -H "Content-Type: application/json" \
  -d '{
    "name": "TechBridge Solutions",
    "country": "Pakistan",
    "sector": "Technology",
    "services": ["Software Development", "AI/ML", "Capacity Building"],
    "certifications": ["ISO 9001", "CMMI Level 3"],
    "years_of_experience": 8,
    "team_size": 45,
    "past_projects": [
      "USAID Digital Literacy Program",
      "UN Women Data Analytics Platform"
    ]
  }'
```

### Step 2 — Upload an RFP PDF

```bash
curl -X POST http://localhost:8000/api/v1/opportunities/upload \
  -F "organization_id=<org-id-from-step-1>" \
  -F "file=@/path/to/rfp.pdf"
```

### Step 3 — Run AI analysis

```bash
curl -X POST http://localhost:8000/api/v1/opportunities/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "opportunity_id": "<opportunity-id-from-step-2>",
    "organization_id": "<org-id-from-step-1>"
  }'
```

### Step 4 — Retrieve full results

```bash
curl http://localhost:8000/api/v1/opportunities/<opportunity-id>
```

---

## Decision Rules

| Condition | Recommendation |
|-----------|----------------|
| `fit_score >= 80` | ✅ **Apply** |
| `50 <= fit_score < 80` | 🔶 **Human Review** |
| `fit_score < 50` | ❌ **Reject** |
| `confidence_score < 70%` | 🚨 **Escalate** (override to Human Review) |
| Missing / ambiguous info | 🚨 **Escalate** |

---

## Project Structure

```
rfp/
├── app/
│   ├── main.py                   # FastAPI app, CORS, routers
│   ├── config.py                 # Pydantic settings (reads .env)
│   ├── database/
│   │   └── supabase.py           # Supabase client singleton
│   ├── models/
│   │   └── schemas.py            # All Pydantic request/response models
│   ├── routes/
│   │   ├── organizations.py      # CRUD for org profiles
│   │   └── opportunities.py      # Upload, analyze, retrieve endpoints
│   ├── services/
│   │   ├── pdf_parser.py         # PyMuPDF extraction + validation
│   │   ├── ai_workflow.py        # LangGraph 6-agent workflow
│   │   └── scoring.py            # Deterministic decision rules
│   └── utils/
│       └── errors.py             # Custom HTTP exceptions + handlers
├── supabase/
│   └── schema.sql                # Full DB schema (run in Supabase SQL Editor)
├── .env.example                  # Environment variable template
├── requirements.txt
└── README.md
```

---

## Deployment

### Render

1. Connect your GitHub repo to Render
2. **Build Command:** `pip install -r requirements.txt`
3. **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add all `.env` variables under **Environment → Environment Variables**

### Railway

1. Connect repo → New Service → GitHub
2. Set **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Add env vars under **Variables** tab

### Procfile (optional)

```
web: uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

---

## AI Agents

| Agent | Purpose | Output Schema |
|-------|---------|---------------|
| `DocumentExtractionAgent` | Extract title, funder, deadline, eligibility, scope, etc. | `ExtractedDocument` |
| `OrgIntelligenceAgent` | Structure org capabilities + identify strengths/gaps | `OrgCapabilities` |
| `CompatibilityScoringAgent` | Generate fit_score/100 + confidence | `ScoringResult` |
| `RiskAnalysisAgent` | Identify risks by category + severity | `RiskAnalysisResult` |
| `DecisionAgent` | Recommend Apply / Reject / Human Review | `DecisionResult` |
| `EscalationAgent` | Flag missing/ambiguous info for human review | `EscalationResult` |

All agent outputs are validated with **Pydantic** before touching the database. Invalid AI responses are caught gracefully and return structured error messages — never raw LLM text.

---

## Health Check

```
GET /health
→ { "status": "healthy", "environment": "development", "llm_provider": "groq", ... }
```

---

## License

MIT
