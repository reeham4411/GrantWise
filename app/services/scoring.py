"""
GrantWise — Scoring Helper
Pure-Python decision logic so the Decision Agent prompt stays small.
"""
from __future__ import annotations
from app.models.schemas import (
    ScoringResult,
    RiskAnalysisResult,
    DecisionResult,
    EscalationResult,
)


def derive_recommendation(fit_score: int, confidence_score: int) -> str:
    """
    Business rules:
      fit >= 80             → Apply
      50 <= fit < 80        → Human Review
      fit < 50              → Reject
      confidence < 70       → override to Human Review (escalate)
    """
    if confidence_score < 70:
        return "Human Review"
    if fit_score >= 80:
        return "Apply"
    if fit_score >= 50:
        return "Human Review"
    return "Reject"


def should_escalate(
    confidence_score: int,
    missing_info: list[str],
    ambiguous_fields: list[str],
) -> bool:
    """Escalate if confidence is low OR there is missing/ambiguous information."""
    return (
        confidence_score < 70
        or len(missing_info) > 0
        or len(ambiguous_fields) > 0
    )


def build_escalation_reason(
    confidence_score: int,
    missing_info: list[str],
    ambiguous_fields: list[str],
) -> str | None:
    parts: list[str] = []
    if confidence_score < 70:
        parts.append(f"AI confidence is {confidence_score}% (threshold: 70%).")
    if missing_info:
        parts.append(f"Missing information: {', '.join(missing_info)}.")
    if ambiguous_fields:
        parts.append(f"Ambiguous fields require human review: {', '.join(ambiguous_fields)}.")
    return " ".join(parts) if parts else None
