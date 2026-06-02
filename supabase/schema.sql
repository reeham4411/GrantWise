-- ============================================================
-- GrantWise — Supabase Database Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- Enable UUID extension (usually already enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ============================================================
-- 1. ORGANIZATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS organizations (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                TEXT NOT NULL,
    country             TEXT NOT NULL,
    sector              TEXT NOT NULL,
    services            TEXT[]      NOT NULL DEFAULT '{}',
    certifications      TEXT[]      NOT NULL DEFAULT '{}',
    years_of_experience INTEGER     NOT NULL DEFAULT 0 CHECK (years_of_experience >= 0),
    team_size           INTEGER     NOT NULL DEFAULT 1 CHECK (team_size >= 1),
    past_projects       TEXT[]      NOT NULL DEFAULT '{}',
    website             TEXT,
    description         TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trg_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();


-- ============================================================
-- 2. OPPORTUNITIES (uploaded RFPs / Grants / Tenders)
-- ============================================================
CREATE TABLE IF NOT EXISTS opportunities (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

    -- File metadata
    file_name       TEXT NOT NULL,
    file_url        TEXT,
    raw_text        TEXT,          -- Extracted PDF text (cached)
    page_count      INTEGER DEFAULT 0,

    -- AI-extracted fields (populated after analysis)
    title           TEXT,
    funder          TEXT,
    deadline        TEXT,
    funding_amount  TEXT,
    location        TEXT,
    sector          TEXT,
    scope           TEXT,

    -- Workflow state
    status          TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','analyzing','complete','failed')),

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_opportunities_updated_at
    BEFORE UPDATE ON opportunities
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE INDEX idx_opportunities_org ON opportunities(organization_id);
CREATE INDEX idx_opportunities_status ON opportunities(status);


-- ============================================================
-- 3. ANALYSIS RESULTS
-- ============================================================
CREATE TABLE IF NOT EXISTS analysis_results (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id      UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,

    -- Scores
    fit_score           INTEGER NOT NULL DEFAULT 0  CHECK (fit_score BETWEEN 0 AND 100),
    confidence_score    INTEGER NOT NULL DEFAULT 0  CHECK (confidence_score BETWEEN 0 AND 100),

    -- Decision
    recommendation      TEXT NOT NULL
                            CHECK (recommendation IN ('Apply','Reject','Human Review')),
    reasoning           TEXT,

    -- Escalation
    escalation_status   BOOLEAN NOT NULL DEFAULT FALSE,
    escalation_reason   TEXT,

    -- Scoring breakdown
    matching_factors    TEXT[] NOT NULL DEFAULT '{}',
    gap_factors         TEXT[] NOT NULL DEFAULT '{}',
    overall_risk_level  TEXT NOT NULL DEFAULT 'medium'
                            CHECK (overall_risk_level IN ('low','medium','high','critical')),

    -- Extracted document intelligence
    extracted_title         TEXT,
    extracted_funder        TEXT,
    extracted_deadline      TEXT,
    extracted_funding_amount TEXT,
    extracted_location      TEXT,
    extracted_sector        TEXT,
    extracted_scope         TEXT,
    eligibility_criteria    TEXT[] NOT NULL DEFAULT '{}',
    evaluation_criteria     TEXT[] NOT NULL DEFAULT '{}',
    submission_requirements TEXT[] NOT NULL DEFAULT '{}',

    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_analysis_results_opportunity ON analysis_results(opportunity_id);
CREATE INDEX idx_analysis_results_recommendation ON analysis_results(recommendation);


-- ============================================================
-- 4. RISKS
-- ============================================================
CREATE TABLE IF NOT EXISTS risks (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    analysis_result_id  UUID NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    opportunity_id      UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,

    category    TEXT NOT NULL
                    CHECK (category IN (
                        'eligibility','deadline','certification','compliance',
                        'missing_requirement','budget','geographic','other'
                    )),
    description TEXT NOT NULL,
    severity    TEXT NOT NULL DEFAULT 'medium'
                    CHECK (severity IN ('low','medium','high','critical')),
    mitigation  TEXT,

    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_risks_analysis ON risks(analysis_result_id);
CREATE INDEX idx_risks_opportunity ON risks(opportunity_id);
CREATE INDEX idx_risks_severity ON risks(severity);


-- ============================================================
-- 5. REQUIRED DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS required_documents (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id  UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,

    document_name   TEXT NOT NULL,
    is_mandatory    BOOLEAN NOT NULL DEFAULT TRUE,
    notes           TEXT,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_required_documents_opportunity ON required_documents(opportunity_id);


-- ============================================================
-- 6. PROPOSAL CHECKLISTS
-- ============================================================
CREATE TABLE IF NOT EXISTS proposal_checklists (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id  UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,

    item            TEXT NOT NULL,
    category        TEXT NOT NULL DEFAULT 'general',
    is_completed    BOOLEAN NOT NULL DEFAULT FALSE,
    priority        TEXT NOT NULL DEFAULT 'medium'
                        CHECK (priority IN ('low','medium','high','critical')),

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_checklist_updated_at
    BEFORE UPDATE ON proposal_checklists
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE INDEX idx_checklist_opportunity ON proposal_checklists(opportunity_id);


-- ============================================================
-- Row Level Security (RLS) — Enable for production
-- ============================================================
-- Uncomment and configure these once you add Supabase Auth:
--
-- ALTER TABLE organizations         ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE opportunities         ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE analysis_results      ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE risks                 ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE required_documents    ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE proposal_checklists   ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- Supabase Storage Bucket (run separately or via dashboard)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('rfp-documents', 'rfp-documents', false)
-- ON CONFLICT DO NOTHING;
