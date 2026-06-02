"""
GrantWise — Pydantic Schemas (Request / Response models)
All AI agent outputs are validated against these models before touching the DB.
"""
from __future__ import annotations
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Literal
from datetime import datetime
import uuid


# ─────────────────────────────────────────────────────────────────────────────
# Organization
# ─────────────────────────────────────────────────────────────────────────────

class OrganizationCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    country: str = Field(..., min_length=2, max_length=100)
    sector: str = Field(..., min_length=2, max_length=100)
    services: List[str] = Field(..., min_length=1)
    certifications: List[str] = Field(default_factory=list)
    years_of_experience: int = Field(..., ge=0, le=200)
    team_size: int = Field(..., ge=1)
    past_projects: List[str] = Field(default_factory=list)
    website: Optional[str] = None
    description: Optional[str] = None


class OrganizationResponse(OrganizationCreate):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# Opportunity (RFP / Grant upload)
# ─────────────────────────────────────────────────────────────────────────────

class OpportunityStatus(str):
    PENDING   = "pending"
    ANALYZING = "analyzing"
    COMPLETE  = "complete"
    FAILED    = "failed"

class OpportunityResponse(BaseModel):
    id: str
    organization_id: str
    file_name: str
    file_url: Optional[str]
    title: Optional[str]
    funder: Optional[str]
    deadline: Optional[str]
    funding_amount: Optional[str]
    location: Optional[str]
    sector: Optional[str]
    scope: Optional[str]
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class OpportunityWithAnalysis(OpportunityResponse):
    analysis: Optional[AnalysisResultResponse] = None
    risks: List[RiskResponse] = []
    required_documents: List[RequiredDocumentResponse] = []
    proposal_checklist: List[ProposalChecklistResponse] = []


# ─────────────────────────────────────────────────────────────────────────────
# AI-extracted document fields (intermediate, not stored directly)
# ─────────────────────────────────────────────────────────────────────────────

class ExtractedDocument(BaseModel):
    title: Optional[str] = None
    funder: Optional[str] = None
    deadline: Optional[str] = None
    funding_amount: Optional[str] = None
    eligibility_criteria: List[str] = Field(default_factory=list)
    required_documents: List[str] = Field(default_factory=list)
    scope_of_work: Optional[str] = None
    location: Optional[str] = None
    evaluation_criteria: List[str] = Field(default_factory=list)
    submission_requirements: List[str] = Field(default_factory=list)
    sector: Optional[str] = None
    raw_summary: Optional[str] = None


class OrgCapabilities(BaseModel):
    name: str
    country: str
    sector: str
    services: List[str]
    certifications: List[str]
    years_of_experience: int
    team_size: int
    past_projects: List[str]
    strengths: List[str] = Field(default_factory=list)
    gaps: List[str] = Field(default_factory=list)


# ─────────────────────────────────────────────────────────────────────────────
# Scoring
# ─────────────────────────────────────────────────────────────────────────────

class ScoringResult(BaseModel):
    fit_score: int = Field(..., ge=0, le=100)
    confidence_score: int = Field(..., ge=0, le=100)
    reasoning: str
    matching_factors: List[str] = Field(default_factory=list)
    gap_factors: List[str] = Field(default_factory=list)


# ─────────────────────────────────────────────────────────────────────────────
# Risk
# ─────────────────────────────────────────────────────────────────────────────

class RiskItem(BaseModel):
    category: Literal[
        "eligibility", "deadline", "certification", "compliance",
        "missing_requirement", "budget", "geographic", "other"
    ]
    description: str
    severity: Literal["low", "medium", "high", "critical"]
    mitigation: Optional[str] = None


class RiskAnalysisResult(BaseModel):
    risks: List[RiskItem] = Field(default_factory=list)
    overall_risk_level: Literal["low", "medium", "high", "critical"] = "medium"


class RiskResponse(BaseModel):
    id: str
    analysis_result_id: str
    category: str
    description: str
    severity: str
    mitigation: Optional[str]

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# Decision
# ─────────────────────────────────────────────────────────────────────────────

class DecisionResult(BaseModel):
    recommendation: Literal["Apply", "Reject", "Human Review"]
    reasoning: str
    key_factors: List[str] = Field(default_factory=list)


# ─────────────────────────────────────────────────────────────────────────────
# Escalation
# ─────────────────────────────────────────────────────────────────────────────

class EscalationResult(BaseModel):
    should_escalate: bool
    escalation_reason: Optional[str] = None
    missing_information: List[str] = Field(default_factory=list)
    ambiguous_fields: List[str] = Field(default_factory=list)


# ─────────────────────────────────────────────────────────────────────────────
# Analysis Result (stored in DB)
# ─────────────────────────────────────────────────────────────────────────────

class AnalysisResultCreate(BaseModel):
    opportunity_id: str
    fit_score: int = Field(..., ge=0, le=100)
    confidence_score: int = Field(..., ge=0, le=100)
    recommendation: Literal["Apply", "Reject", "Human Review"]
    reasoning: str
    escalation_status: bool = False
    escalation_reason: Optional[str] = None
    matching_factors: List[str] = Field(default_factory=list)
    gap_factors: List[str] = Field(default_factory=list)
    overall_risk_level: str = "medium"
    extracted_title: Optional[str] = None
    extracted_funder: Optional[str] = None
    extracted_deadline: Optional[str] = None
    extracted_funding_amount: Optional[str] = None
    extracted_location: Optional[str] = None
    extracted_sector: Optional[str] = None
    extracted_scope: Optional[str] = None
    eligibility_criteria: List[str] = Field(default_factory=list)
    evaluation_criteria: List[str] = Field(default_factory=list)
    submission_requirements: List[str] = Field(default_factory=list)


class AnalysisResultResponse(AnalysisResultCreate):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# Required Documents
# ─────────────────────────────────────────────────────────────────────────────

class RequiredDocumentResponse(BaseModel):
    id: str
    opportunity_id: str
    document_name: str
    is_mandatory: bool
    notes: Optional[str]

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# Proposal Checklist
# ─────────────────────────────────────────────────────────────────────────────

class ProposalChecklistResponse(BaseModel):
    id: str
    opportunity_id: str
    item: str
    category: str
    is_completed: bool
    priority: str

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# API Response Wrappers
# ─────────────────────────────────────────────────────────────────────────────

class APIResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict | list] = None


class AnalyzeRequest(BaseModel):
    opportunity_id: str
    organization_id: str


class ParsePDFResponse(BaseModel):
    opportunity_id: str
    page_count: int
    character_count: int
    preview: str   # first 500 chars
