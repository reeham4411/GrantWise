"""
GrantWise — LangGraph Multi-Agent AI Workflow
Agents: DocumentExtraction → OrgIntelligence → CompatibilityScoring
        → RiskAnalysis → Decision → Escalation
All agent outputs are validated with Pydantic before being returned.
"""
from __future__ import annotations

import json
import logging
import re
from typing import Any, TypedDict

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from langchain_core.language_models.chat_models import BaseChatModel
from langgraph.graph import StateGraph, END

from app.config import settings
from app.models.schemas import (
    ExtractedDocument,
    OrgCapabilities,
    ScoringResult,
    RiskAnalysisResult,
    RiskItem,
    DecisionResult,
    EscalationResult,
)
from app.services.scoring import (
    derive_recommendation,
    should_escalate,
    build_escalation_reason,
)

logger = logging.getLogger("grantwise.ai")


# ─────────────────────────────────────────────────────────────────────────────
# LLM Factory
# ─────────────────────────────────────────────────────────────────────────────

def _build_llm() -> BaseChatModel:
    if settings.LLM_PROVIDER == "groq":
        return ChatGroq(
            model=settings.LLM_MODEL,
            api_key=settings.GROQ_API_KEY,
            temperature=0.1,
            max_tokens=4096,
        )
    # OpenAI fallback
    from langchain_openai import ChatOpenAI
    return ChatOpenAI(
        model=settings.LLM_MODEL,
        api_key=settings.OPENAI_API_KEY,
        temperature=0.1,
        max_tokens=4096,
    )


# ─────────────────────────────────────────────────────────────────────────────
# Shared LLM call helper
# ─────────────────────────────────────────────────────────────────────────────

def _call_llm(llm: BaseChatModel, system: str, user: str) -> str:
    """Call the LLM and return the raw string response."""
    messages = [SystemMessage(content=system), HumanMessage(content=user)]
    response = llm.invoke(messages)
    return response.content.strip()


def _parse_json_response(raw: str, model_cls, agent_name: str):
    """
    Extract JSON from LLM output (handles markdown fences), parse with
    the given Pydantic model. Raises ValueError on failure.
    """
    # Strip markdown code fences if present
    cleaned = re.sub(r"```(?:json)?\s*", "", raw).replace("```", "").strip()

    # Find first JSON object/array
    match = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", cleaned)
    if not match:
        raise ValueError(f"[{agent_name}] No JSON found in LLM output:\n{raw[:300]}")

    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError as exc:
        raise ValueError(f"[{agent_name}] JSON decode error: {exc}\nRaw: {raw[:300]}")

    try:
        return model_cls(**data) if isinstance(data, dict) else model_cls(data)
    except Exception as exc:
        raise ValueError(f"[{agent_name}] Pydantic validation error: {exc}")


# ─────────────────────────────────────────────────────────────────────────────
# LangGraph State
# ─────────────────────────────────────────────────────────────────────────────

class WorkflowState(TypedDict):
    # Inputs
    pdf_text: str
    org_profile: dict

    # Agent outputs
    extracted_doc: dict | None
    org_capabilities: dict | None
    scoring: dict | None
    risk_analysis: dict | None
    decision: dict | None
    escalation: dict | None

    # Error tracking
    errors: list[str]


# ─────────────────────────────────────────────────────────────────────────────
# Agent 1 — Document Extraction Agent
# ─────────────────────────────────────────────────────────────────────────────

EXTRACTION_SYSTEM = """You are an expert document analyst specializing in RFPs, grants, and procurement tenders.
Extract all key information from the document text and return ONLY valid JSON.
Do not include any explanation or markdown formatting outside the JSON object.

Return a JSON object with these exact keys:
{
  "title": "string or null",
  "funder": "string or null",
  "deadline": "string or null",
  "funding_amount": "string or null",
  "eligibility_criteria": ["list of strings"],
  "required_documents": ["list of strings"],
  "scope_of_work": "string or null",
  "location": "string or null",
  "evaluation_criteria": ["list of strings"],
  "submission_requirements": ["list of strings"],
  "sector": "string or null",
  "raw_summary": "2-3 sentence summary of the opportunity"
}
"""

def document_extraction_agent(state: WorkflowState) -> WorkflowState:
    logger.info("▶ DocumentExtractionAgent running")
    llm = _build_llm()

    # Truncate very long PDFs to avoid token limits (first 12000 chars)
    text_sample = state["pdf_text"][:12000]

    user_prompt = f"""Extract all relevant information from this document text:

--- DOCUMENT TEXT START ---
{text_sample}
--- DOCUMENT TEXT END ---

Return ONLY the JSON object."""

    try:
        raw = _call_llm(llm, EXTRACTION_SYSTEM, user_prompt)
        extracted = _parse_json_response(raw, ExtractedDocument, "DocumentExtractionAgent")
        state["extracted_doc"] = extracted.model_dump()
        logger.info(f"✅ Document extracted: title={extracted.title}")
    except Exception as exc:
        err = f"DocumentExtractionAgent failed: {exc}"
        logger.error(err)
        state["errors"].append(err)
        state["extracted_doc"] = ExtractedDocument().model_dump()

    return state


# ─────────────────────────────────────────────────────────────────────────────
# Agent 2 — Organization Intelligence Agent
# ─────────────────────────────────────────────────────────────────────────────

ORG_SYSTEM = """You are an organizational capability analyst.
Given an organization profile, structure and evaluate their capabilities for grant/RFP bidding.
Return ONLY valid JSON — no markdown, no explanation.

Return a JSON object with these exact keys:
{
  "name": "string",
  "country": "string",
  "sector": "string",
  "services": ["list"],
  "certifications": ["list"],
  "years_of_experience": 0,
  "team_size": 0,
  "past_projects": ["list"],
  "strengths": ["list of 3-5 key organizational strengths relevant to bidding"],
  "gaps": ["list of potential gaps or weaknesses"]
}
"""

def org_intelligence_agent(state: WorkflowState) -> WorkflowState:
    logger.info("▶ OrgIntelligenceAgent running")
    llm = _build_llm()

    user_prompt = f"""Analyze this organization profile and structure their capabilities:

{json.dumps(state['org_profile'], indent=2)}

Return ONLY the JSON object."""

    try:
        raw = _call_llm(llm, ORG_SYSTEM, user_prompt)
        caps = _parse_json_response(raw, OrgCapabilities, "OrgIntelligenceAgent")
        state["org_capabilities"] = caps.model_dump()
        logger.info("✅ Organization intelligence structured")
    except Exception as exc:
        err = f"OrgIntelligenceAgent failed: {exc}"
        logger.error(err)
        state["errors"].append(err)
        # Fallback: use raw profile
        profile = state["org_profile"]
        state["org_capabilities"] = {
            **profile,
            "strengths": profile.get("services", [])[:3],
            "gaps": [],
        }

    return state


# ─────────────────────────────────────────────────────────────────────────────
# Agent 3 — Compatibility Scoring Agent
# ─────────────────────────────────────────────────────────────────────────────

SCORING_SYSTEM = """You are a grant opportunity compatibility scoring expert.
Compare an organization's capabilities against an RFP/grant opportunity and produce a fit score.
Return ONLY valid JSON — no markdown, no explanation.

Return a JSON object with these exact keys:
{
  "fit_score": 0,
  "confidence_score": 0,
  "reasoning": "string explaining the score",
  "matching_factors": ["list of factors where org matches the opportunity"],
  "gap_factors": ["list of factors where org falls short"]
}

Rules:
- fit_score: 0-100 integer reflecting how well the org matches
- confidence_score: 0-100 integer reflecting how confident you are (lower if info is ambiguous)
- Be rigorous; do not inflate scores
"""

def compatibility_scoring_agent(state: WorkflowState) -> WorkflowState:
    logger.info("▶ CompatibilityScoringAgent running")
    llm = _build_llm()

    user_prompt = f"""Score the compatibility between this organization and this opportunity.

ORGANIZATION CAPABILITIES:
{json.dumps(state['org_capabilities'], indent=2)}

OPPORTUNITY DETAILS:
{json.dumps(state['extracted_doc'], indent=2)}

Return ONLY the JSON object with fit_score, confidence_score, reasoning, matching_factors, gap_factors."""

    try:
        raw = _call_llm(llm, SCORING_SYSTEM, user_prompt)
        scoring = _parse_json_response(raw, ScoringResult, "CompatibilityScoringAgent")
        state["scoring"] = scoring.model_dump()
        logger.info(f"✅ Fit score: {scoring.fit_score}, Confidence: {scoring.confidence_score}")
    except Exception as exc:
        err = f"CompatibilityScoringAgent failed: {exc}"
        logger.error(err)
        state["errors"].append(err)
        state["scoring"] = {
            "fit_score": 0,
            "confidence_score": 0,
            "reasoning": "Scoring failed due to an AI error.",
            "matching_factors": [],
            "gap_factors": [],
        }

    return state


# ─────────────────────────────────────────────────────────────────────────────
# Agent 4 — Risk Analysis Agent
# ─────────────────────────────────────────────────────────────────────────────

RISK_SYSTEM = """You are a grant and procurement risk analyst.
Identify all risks an organization faces when applying to a specific RFP or grant.
Return ONLY valid JSON — no markdown, no explanation.

Return a JSON object with these exact keys:
{
  "risks": [
    {
      "category": "one of: eligibility | deadline | certification | compliance | missing_requirement | budget | geographic | other",
      "description": "string describing the risk",
      "severity": "one of: low | medium | high | critical",
      "mitigation": "string describing how to address this risk or null"
    }
  ],
  "overall_risk_level": "one of: low | medium | high | critical"
}

If there are no risks, return an empty risks array with overall_risk_level: low.
"""

def risk_analysis_agent(state: WorkflowState) -> WorkflowState:
    logger.info("▶ RiskAnalysisAgent running")
    llm = _build_llm()

    user_prompt = f"""Identify all risks for this organization applying to this opportunity.

ORGANIZATION:
{json.dumps(state['org_capabilities'], indent=2)}

OPPORTUNITY:
{json.dumps(state['extracted_doc'], indent=2)}

COMPATIBILITY ANALYSIS:
{json.dumps(state['scoring'], indent=2)}

Return ONLY the JSON object."""

    try:
        raw = _call_llm(llm, RISK_SYSTEM, user_prompt)
        risk_result = _parse_json_response(raw, RiskAnalysisResult, "RiskAnalysisAgent")
        state["risk_analysis"] = risk_result.model_dump()
        logger.info(f"✅ Risk analysis: {len(risk_result.risks)} risks, level={risk_result.overall_risk_level}")
    except Exception as exc:
        err = f"RiskAnalysisAgent failed: {exc}"
        logger.error(err)
        state["errors"].append(err)
        state["risk_analysis"] = {"risks": [], "overall_risk_level": "medium"}

    return state


# ─────────────────────────────────────────────────────────────────────────────
# Agent 5 — Decision Agent
# ─────────────────────────────────────────────────────────────────────────────

DECISION_SYSTEM = """You are a strategic grant decision advisor.
Based on all analysis, provide a clear recommendation.
Return ONLY valid JSON — no markdown, no explanation.

Return a JSON object with these exact keys:
{
  "recommendation": "one of: Apply | Reject | Human Review",
  "reasoning": "string with detailed rationale",
  "key_factors": ["list of 3-5 most decisive factors"]
}

Decision guidelines:
- Apply: fit_score >= 80 AND risks are manageable AND org meets key eligibility
- Reject: fit_score < 50 OR critical eligibility gaps OR critical unmitigable risks
- Human Review: everything in between or when information is incomplete
"""

def decision_agent(state: WorkflowState) -> WorkflowState:
    logger.info("▶ DecisionAgent running")
    llm = _build_llm()

    fit_score = (state.get("scoring") or {}).get("fit_score", 0)
    confidence_score = (state.get("scoring") or {}).get("confidence_score", 0)

    # Apply deterministic rules first
    deterministic_rec = derive_recommendation(fit_score, confidence_score)

    user_prompt = f"""Make a final recommendation for this opportunity.

FIT SCORE: {fit_score}/100
CONFIDENCE: {confidence_score}%
DETERMINISTIC RULE SUGGESTS: {deterministic_rec}

SCORING REASONING:
{json.dumps(state['scoring'], indent=2)}

RISK ANALYSIS:
{json.dumps(state['risk_analysis'], indent=2)}

OPPORTUNITY:
{json.dumps(state['extracted_doc'], indent=2)}

Return ONLY the JSON object. The recommendation MUST align with: {deterministic_rec} unless you have a compelling reason to override."""

    try:
        raw = _call_llm(llm, DECISION_SYSTEM, user_prompt)
        decision = _parse_json_response(raw, DecisionResult, "DecisionAgent")
        # Enforce deterministic rule override for safety
        if confidence_score < 70 and decision.recommendation == "Apply":
            decision.recommendation = "Human Review"
        state["decision"] = decision.model_dump()
        logger.info(f"✅ Decision: {decision.recommendation}")
    except Exception as exc:
        err = f"DecisionAgent failed: {exc}"
        logger.error(err)
        state["errors"].append(err)
        state["decision"] = {
            "recommendation": deterministic_rec,
            "reasoning": "Decision based on deterministic scoring rules (AI agent failed).",
            "key_factors": [],
        }

    return state


# ─────────────────────────────────────────────────────────────────────────────
# Agent 6 — Escalation Agent
# ─────────────────────────────────────────────────────────────────────────────

ESCALATION_SYSTEM = """You are an escalation assessment specialist for grant applications.
Determine if this opportunity needs human review due to uncertainty or missing information.
Return ONLY valid JSON — no markdown, no explanation.

Return a JSON object with these exact keys:
{
  "should_escalate": true or false,
  "escalation_reason": "string or null",
  "missing_information": ["list of missing fields that could affect decision"],
  "ambiguous_fields": ["list of fields that are unclear or contradictory"]
}
"""

def escalation_agent(state: WorkflowState) -> WorkflowState:
    logger.info("▶ EscalationAgent running")
    llm = _build_llm()

    confidence_score = (state.get("scoring") or {}).get("confidence_score", 0)

    user_prompt = f"""Assess whether this opportunity requires human escalation.

CONFIDENCE SCORE: {confidence_score}%
EXTRACTED DOCUMENT: {json.dumps(state['extracted_doc'], indent=2)}
RISKS: {json.dumps(state['risk_analysis'], indent=2)}
DECISION: {json.dumps(state['decision'], indent=2)}
ERRORS DURING ANALYSIS: {state.get('errors', [])}

Return ONLY the JSON object."""

    try:
        raw = _call_llm(llm, ESCALATION_SYSTEM, user_prompt)
        escalation = _parse_json_response(raw, EscalationResult, "EscalationAgent")

        # Apply deterministic override
        missing = escalation.missing_information
        ambiguous = escalation.ambiguous_fields
        if should_escalate(confidence_score, missing, ambiguous):
            escalation.should_escalate = True
            if not escalation.escalation_reason:
                escalation.escalation_reason = build_escalation_reason(
                    confidence_score, missing, ambiguous
                )

        state["escalation"] = escalation.model_dump()
        logger.info(f"✅ Escalation: {escalation.should_escalate}")
    except Exception as exc:
        err = f"EscalationAgent failed: {exc}"
        logger.error(err)
        state["errors"].append(err)
        # Safe default
        state["escalation"] = {
            "should_escalate": confidence_score < 70,
            "escalation_reason": build_escalation_reason(confidence_score, [], []),
            "missing_information": [],
            "ambiguous_fields": [],
        }

    return state


# ─────────────────────────────────────────────────────────────────────────────
# Build LangGraph
# ─────────────────────────────────────────────────────────────────────────────

def _build_graph():
    graph = StateGraph(WorkflowState)

    graph.add_node("document_extraction_agent", document_extraction_agent)
    graph.add_node("org_intelligence_agent", org_intelligence_agent)
    graph.add_node("compatibility_scoring_agent", compatibility_scoring_agent)
    graph.add_node("risk_analysis_agent", risk_analysis_agent)
    graph.add_node("decision_agent", decision_agent)
    graph.add_node("escalation_agent", escalation_agent)

    graph.set_entry_point("document_extraction_agent")

    graph.add_edge("document_extraction_agent", "org_intelligence_agent")
    graph.add_edge("org_intelligence_agent", "compatibility_scoring_agent")
    graph.add_edge("compatibility_scoring_agent", "risk_analysis_agent")
    graph.add_edge("risk_analysis_agent", "decision_agent")
    graph.add_edge("decision_agent", "escalation_agent")
    graph.add_edge("escalation_agent", END)

    return graph.compile()


_workflow = None  # lazy-loaded singleton

def get_workflow():
    global _workflow
    if _workflow is None:
        _workflow = _build_graph()
    return _workflow


# ─────────────────────────────────────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────────────────────────────────────

def run_analysis_workflow(pdf_text: str, org_profile: dict) -> dict:
    """
    Run the full multi-agent workflow.
    Returns a structured dict with all agent results.
    """
    initial_state: WorkflowState = {
        "pdf_text": pdf_text,
        "org_profile": org_profile,
        "extracted_doc": None,
        "org_capabilities": None,
        "scoring": None,
        "risk_analysis": None,
        "decision": None,
        "escalation": None,
        "errors": [],
    }

    logger.info("🚀 Starting GrantWise AI workflow")
    final_state = get_workflow().invoke(initial_state)
    logger.info("✅ AI workflow complete")

    return {
        "extracted_doc":    final_state.get("extracted_doc") or {},
        "org_capabilities": final_state.get("org_capabilities") or {},
        "scoring":          final_state.get("scoring") or {},
        "risk_analysis":    final_state.get("risk_analysis") or {},
        "decision":         final_state.get("decision") or {},
        "escalation":       final_state.get("escalation") or {},
        "errors":           final_state.get("errors") or [],
    }
