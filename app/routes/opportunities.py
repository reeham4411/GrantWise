"""
GrantWise — Opportunities Routes
Handles: PDF upload, text parsing, AI analysis, result retrieval, deletion
"""
from __future__ import annotations

import io
import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, File, Form, UploadFile

from app.database.supabase import get_supabase
from app.models.schemas import (
    AnalyzeRequest,
    AnalysisResultCreate,
    APIResponse,
    ParsePDFResponse,
)
from app.services.pdf_parser import (
    extract_text_from_bytes,
    get_pdf_preview,
    validate_pdf_bytes,
)
from app.services.ai_workflow import run_analysis_workflow
from app.utils.errors import bad_request, internal_error, not_found

logger = logging.getLogger("grantwise.opportunities")
router = APIRouter(prefix="/opportunities", tags=["Opportunities"])

# Supabase storage bucket name for PDFs
BUCKET_NAME = "rfp-documents"


# ─────────────────────────────────────────────────────────────────────────────
# Helper: upload file bytes to Supabase Storage
# ─────────────────────────────────────────────────────────────────────────────
def _upload_to_storage(db, file_bytes: bytes, filename: str, opportunity_id: str) -> str | None:
    """Upload PDF to Supabase Storage and return the public URL."""
    try:
        path = f"{opportunity_id}/{filename}"
        db.storage.from_(BUCKET_NAME).upload(
            path=path,
            file=file_bytes,
            file_options={"content-type": "application/pdf"},
        )
        public_url = db.storage.from_(BUCKET_NAME).get_public_url(path)
        return public_url
    except Exception as exc:
        logger.warning(f"Storage upload failed (non-fatal): {exc}")
        return None  # Storage is optional; DB row still created


# ─────────────────────────────────────────────────────────────────────────────
# POST /opportunities/upload
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/upload", response_model=APIResponse, status_code=201)
async def upload_rfp(
    organization_id: str = Form(...),
    file: UploadFile = File(...),
):
    """
    Upload an RFP/Grant/Tender PDF.
    - Validates it is a real PDF
    - Extracts and caches raw text in Supabase
    - Returns the opportunity ID for subsequent analysis
    """
    db = get_supabase()

    # ── Validate org exists ───────────────────────────────────────────────────
    org_check = db.table("organizations").select("id").eq("id", organization_id).execute()
    if not org_check.data:
        raise not_found("Organization", organization_id)

    # ── Read & validate file ──────────────────────────────────────────────────
    file_bytes = await file.read()
    validate_pdf_bytes(file_bytes, file.filename or "upload.pdf")

    # ── Extract text ──────────────────────────────────────────────────────────
    full_text, page_count = extract_text_from_bytes(file_bytes)

    opportunity_id = str(uuid.uuid4())

    # ── Upload to Supabase Storage (best-effort) ──────────────────────────────
    file_url = _upload_to_storage(db, file_bytes, file.filename or "document.pdf", opportunity_id)

    # ── Create opportunity row ────────────────────────────────────────────────
    now = datetime.now(timezone.utc).isoformat()
    opportunity_row = {
        "id": opportunity_id,
        "organization_id": organization_id,
        "file_name": file.filename or "document.pdf",
        "file_url": file_url,
        "raw_text": full_text,
        "page_count": page_count,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }

    try:
        result = db.table("opportunities").insert(opportunity_row).execute()
        opp = result.data[0] if result.data else opportunity_row
        logger.info(f"Opportunity created: {opportunity_id} ({page_count} pages, {len(full_text)} chars)")
    except Exception as exc:
        logger.error(f"DB insert failed: {exc}")
        raise internal_error(f"Failed to save opportunity: {exc}")

    return APIResponse(
        success=True,
        message="PDF uploaded and parsed successfully. Ready for AI analysis.",
        data={
            "opportunity_id": opportunity_id,
            "file_name": file.filename,
            "page_count": page_count,
            "character_count": len(full_text),
            "text_preview": get_pdf_preview(full_text),
            "status": "pending",
        },
    )


# ─────────────────────────────────────────────────────────────────────────────
# POST /opportunities/parse/{opportunity_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/parse/{opportunity_id}", response_model=APIResponse)
async def get_parsed_text(opportunity_id: str):
    """
    Return parsed PDF text and stats for an already-uploaded opportunity.
    Useful for debugging or manual inspection.
    """
    db = get_supabase()
    result = db.table("opportunities").select("id,file_name,raw_text,page_count").eq("id", opportunity_id).execute()
    if not result.data:
        raise not_found("Opportunity", opportunity_id)

    row = result.data[0]
    raw_text = row.get("raw_text") or ""

    return APIResponse(
        success=True,
        message="Parsed text retrieved.",
        data={
            "opportunity_id": opportunity_id,
            "file_name": row["file_name"],
            "page_count": row.get("page_count", 0),
            "character_count": len(raw_text),
            "preview": get_pdf_preview(raw_text),
        },
    )


# ─────────────────────────────────────────────────────────────────────────────
# POST /opportunities/analyze
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/analyze", response_model=APIResponse)
async def analyze_opportunity(payload: AnalyzeRequest):
    """
    Run the full 6-agent LangGraph AI workflow on an uploaded opportunity.
    Stores analysis_results, risks, required_documents, and proposal_checklist.
    """
    db = get_supabase()

    # ── Fetch opportunity ─────────────────────────────────────────────────────
    opp_result = (
        db.table("opportunities")
        .select("*")
        .eq("id", payload.opportunity_id)
        .execute()
    )
    if not opp_result.data:
        raise not_found("Opportunity", payload.opportunity_id)
    opportunity = opp_result.data[0]

    if not opportunity.get("raw_text"):
        raise bad_request("This opportunity has no parsed text. Please upload the PDF first.")

    # ── Fetch organization ────────────────────────────────────────────────────
    org_result = (
        db.table("organizations")
        .select("*")
        .eq("id", payload.organization_id)
        .execute()
    )
    if not org_result.data:
        raise not_found("Organization", payload.organization_id)
    org = org_result.data[0]

    # ── Mark as analyzing ─────────────────────────────────────────────────────
    db.table("opportunities").update({"status": "analyzing", "updated_at": datetime.now(timezone.utc).isoformat()}).eq("id", payload.opportunity_id).execute()

    # ── Run AI workflow ───────────────────────────────────────────────────────
    try:
        workflow_result = run_analysis_workflow(
            pdf_text=opportunity["raw_text"],
            org_profile=org,
        )
    except Exception as exc:
        db.table("opportunities").update({"status": "failed"}).eq("id", payload.opportunity_id).execute()
        logger.error(f"AI workflow exception: {exc}")
        raise internal_error(f"AI analysis failed: {exc}")

    extracted  = workflow_result.get("extracted_doc") or {}
    scoring    = workflow_result.get("scoring") or {}
    risk_data  = workflow_result.get("risk_analysis") or {}
    decision   = workflow_result.get("decision") or {}
    escalation = workflow_result.get("escalation") or {}

    # ── Save analysis_result ──────────────────────────────────────────────────
    now = datetime.now(timezone.utc).isoformat()
    analysis_row = {
        "opportunity_id":       payload.opportunity_id,
        "fit_score":            scoring.get("fit_score", 0),
        "confidence_score":     scoring.get("confidence_score", 0),
        "recommendation":       decision.get("recommendation", "Human Review"),
        "reasoning":            decision.get("reasoning", ""),
        "escalation_status":    escalation.get("should_escalate", False),
        "escalation_reason":    escalation.get("escalation_reason"),
        "matching_factors":     scoring.get("matching_factors", []),
        "gap_factors":          scoring.get("gap_factors", []),
        "overall_risk_level":   risk_data.get("overall_risk_level", "medium"),
        "extracted_title":      extracted.get("title"),
        "extracted_funder":     extracted.get("funder"),
        "extracted_deadline":   extracted.get("deadline"),
        "extracted_funding_amount": extracted.get("funding_amount"),
        "extracted_location":   extracted.get("location"),
        "extracted_sector":     extracted.get("sector"),
        "extracted_scope":      extracted.get("scope_of_work"),
        "eligibility_criteria": extracted.get("eligibility_criteria", []),
        "evaluation_criteria":  extracted.get("evaluation_criteria", []),
        "submission_requirements": extracted.get("submission_requirements", []),
        "created_at": now,
    }

    try:
        # Validate with Pydantic before inserting
        validated = AnalysisResultCreate(**analysis_row)
        ar_result = db.table("analysis_results").insert(validated.model_dump()).execute()
        analysis_id = ar_result.data[0]["id"] if ar_result.data else None
    except Exception as exc:
        db.table("opportunities").update({"status": "failed"}).eq("id", payload.opportunity_id).execute()
        logger.error(f"analysis_results insert failed: {exc}")
        raise internal_error(f"Failed to save analysis results: {exc}")

    # ── Save risks ────────────────────────────────────────────────────────────
    risks = risk_data.get("risks", [])
    if risks and analysis_id:
        risk_rows = [
            {
                "analysis_result_id": analysis_id,
                "opportunity_id": payload.opportunity_id,
                "category": r.get("category", "other"),
                "description": r.get("description", ""),
                "severity": r.get("severity", "medium"),
                "mitigation": r.get("mitigation"),
            }
            for r in risks
        ]
        try:
            db.table("risks").insert(risk_rows).execute()
        except Exception as exc:
            logger.warning(f"Risks insert failed (non-fatal): {exc}")

    # ── Save required_documents ───────────────────────────────────────────────
    req_docs = extracted.get("required_documents", [])
    if req_docs:
        doc_rows = [
            {
                "opportunity_id": payload.opportunity_id,
                "document_name": doc,
                "is_mandatory": True,
                "notes": None,
            }
            for doc in req_docs
        ]
        try:
            db.table("required_documents").insert(doc_rows).execute()
        except Exception as exc:
            logger.warning(f"Required docs insert failed (non-fatal): {exc}")

    # ── Save proposal_checklist ───────────────────────────────────────────────
    submission_reqs = extracted.get("submission_requirements", [])
    if submission_reqs:
        checklist_rows = [
            {
                "opportunity_id": payload.opportunity_id,
                "item": req,
                "category": "submission",
                "is_completed": False,
                "priority": "high",
            }
            for req in submission_reqs
        ]
        try:
            db.table("proposal_checklists").insert(checklist_rows).execute()
        except Exception as exc:
            logger.warning(f"Checklist insert failed (non-fatal): {exc}")

    # ── Update opportunity with extracted metadata ────────────────────────────
    opportunity_update = {
        "title":          extracted.get("title"),
        "funder":         extracted.get("funder"),
        "deadline":       extracted.get("deadline"),
        "funding_amount": extracted.get("funding_amount"),
        "location":       extracted.get("location"),
        "sector":         extracted.get("sector"),
        "scope":          extracted.get("scope_of_work"),
        "status":         "complete",
        "updated_at":     now,
    }
    db.table("opportunities").update(opportunity_update).eq("id", payload.opportunity_id).execute()

    logger.info(f"✅ Analysis complete for {payload.opportunity_id} → {decision.get('recommendation')}")

    return APIResponse(
        success=True,
        message=f"AI analysis complete. Recommendation: {decision.get('recommendation')}",
        data={
            "opportunity_id":   payload.opportunity_id,
            "analysis_id":      analysis_id,
            "fit_score":        scoring.get("fit_score"),
            "confidence_score": scoring.get("confidence_score"),
            "recommendation":   decision.get("recommendation"),
            "escalation":       escalation.get("should_escalate"),
            "risk_level":       risk_data.get("overall_risk_level"),
            "ai_errors":        workflow_result.get("errors", []),
        },
    )


# ─────────────────────────────────────────────────────────────────────────────
# GET /opportunities
# ─────────────────────────────────────────────────────────────────────────────
@router.get("", response_model=APIResponse)
async def list_opportunities(organization_id: str | None = None):
    """
    List all opportunities. Optionally filter by organization_id.
    Does NOT include full analysis to keep response lightweight.
    """
    db = get_supabase()
    try:
        query = (
            db.table("opportunities")
            .select(
                "id, organization_id, file_name, file_url, title, funder, deadline,"
                "funding_amount, location, sector, scope, status, created_at, updated_at"
            )
            .order("created_at", desc=True)
        )
        if organization_id:
            query = query.eq("organization_id", organization_id)

        result = query.execute()
        return APIResponse(
            success=True,
            message=f"Found {len(result.data)} opportunity/ies.",
            data=result.data,
        )
    except Exception as exc:
        logger.error(f"list_opportunities error: {exc}")
        raise internal_error(str(exc))


# ─────────────────────────────────────────────────────────────────────────────
# GET /opportunities/{opportunity_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/{opportunity_id}", response_model=APIResponse)
async def get_opportunity(opportunity_id: str):
    """
    Retrieve a single opportunity with full analysis, risks,
    required documents, and proposal checklist.
    """
    db = get_supabase()

    # Opportunity
    opp_res = (
        db.table("opportunities")
        .select(
            "id, organization_id, file_name, file_url, title, funder, deadline,"
            "funding_amount, location, sector, scope, status, created_at, updated_at"
        )
        .eq("id", opportunity_id)
        .execute()
    )
    if not opp_res.data:
        raise not_found("Opportunity", opportunity_id)
    opp = opp_res.data[0]

    # Analysis result
    ar_res = (
        db.table("analysis_results")
        .select("*")
        .eq("opportunity_id", opportunity_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    analysis = ar_res.data[0] if ar_res.data else None

    # Risks
    risks = []
    if analysis:
        r_res = (
            db.table("risks")
            .select("*")
            .eq("analysis_result_id", analysis["id"])
            .execute()
        )
        risks = r_res.data or []

    # Required documents
    docs_res = (
        db.table("required_documents")
        .select("*")
        .eq("opportunity_id", opportunity_id)
        .execute()
    )
    required_docs = docs_res.data or []

    # Proposal checklist
    cl_res = (
        db.table("proposal_checklists")
        .select("*")
        .eq("opportunity_id", opportunity_id)
        .execute()
    )
    checklist = cl_res.data or []

    return APIResponse(
        success=True,
        message="Opportunity retrieved with full analysis.",
        data={
            **opp,
            "analysis": analysis,
            "risks": risks,
            "required_documents": required_docs,
            "proposal_checklist": checklist,
        },
    )


# ─────────────────────────────────────────────────────────────────────────────
# DELETE /opportunities/{opportunity_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.delete("/{opportunity_id}", response_model=APIResponse)
async def delete_opportunity(opportunity_id: str):
    """
    Delete an opportunity and all related data (cascade via FK in DB).
    """
    db = get_supabase()
    check = db.table("opportunities").select("id").eq("id", opportunity_id).execute()
    if not check.data:
        raise not_found("Opportunity", opportunity_id)

    try:
        db.table("opportunities").delete().eq("id", opportunity_id).execute()
        logger.info(f"Opportunity deleted: {opportunity_id}")
        return APIResponse(
            success=True,
            message="Opportunity and all related data deleted.",
        )
    except Exception as exc:
        logger.error(f"delete_opportunity error: {exc}")
        raise internal_error(str(exc))
