"""
GrantWise — Organization Routes
CRUD: Create, List, Get, Delete organizations
"""
from __future__ import annotations

import logging
from fastapi import APIRouter
from app.database.supabase import get_supabase
from app.models.schemas import OrganizationCreate, OrganizationResponse, APIResponse
from app.utils.errors import not_found, internal_error

logger = logging.getLogger("grantwise.orgs")
router = APIRouter(prefix="/organizations", tags=["Organizations"])


@router.post("", response_model=APIResponse, status_code=201)
async def create_organization(payload: OrganizationCreate):
    """
    Create a new organization profile.
    The organization profile is used by the AI to assess fit for opportunities.
    """
    db = get_supabase()
    try:
        result = (
            db.table("organizations")
            .insert(payload.model_dump())
            .execute()
        )
        org = result.data[0] if result.data else None
        if not org:
            raise internal_error("Failed to create organization — no data returned.")

        logger.info(f"Organization created: {org['id']} — {org['name']}")
        return APIResponse(
            success=True,
            message="Organization profile created successfully.",
            data=org,
        )
    except Exception as exc:
        logger.error(f"create_organization error: {exc}")
        raise internal_error(str(exc))


@router.get("", response_model=APIResponse)
async def list_organizations():
    """Return all organization profiles."""
    db = get_supabase()
    try:
        result = (
            db.table("organizations")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
        return APIResponse(
            success=True,
            message=f"Found {len(result.data)} organization(s).",
            data=result.data,
        )
    except Exception as exc:
        logger.error(f"list_organizations error: {exc}")
        raise internal_error(str(exc))


@router.get("/{org_id}", response_model=APIResponse)
async def get_organization(org_id: str):
    """Retrieve a single organization by ID."""
    db = get_supabase()
    try:
        result = (
            db.table("organizations")
            .select("*")
            .eq("id", org_id)
            .execute()
        )
        if not result.data:
            raise not_found("Organization", org_id)

        return APIResponse(
            success=True,
            message="Organization retrieved.",
            data=result.data[0],
        )
    except Exception as exc:
        if hasattr(exc, "status_code"):
            raise
        logger.error(f"get_organization error: {exc}")
        raise internal_error(str(exc))


@router.put("/{org_id}", response_model=APIResponse)
async def update_organization(org_id: str, payload: OrganizationCreate):
    """Update an existing organization profile."""
    db = get_supabase()
    try:
        # Check exists
        check = db.table("organizations").select("id").eq("id", org_id).execute()
        if not check.data:
            raise not_found("Organization", org_id)

        result = (
            db.table("organizations")
            .update(payload.model_dump())
            .eq("id", org_id)
            .execute()
        )
        return APIResponse(
            success=True,
            message="Organization profile updated.",
            data=result.data[0] if result.data else None,
        )
    except Exception as exc:
        if hasattr(exc, "status_code"):
            raise
        logger.error(f"update_organization error: {exc}")
        raise internal_error(str(exc))


@router.delete("/{org_id}", response_model=APIResponse)
async def delete_organization(org_id: str):
    """Delete an organization profile."""
    db = get_supabase()
    try:
        check = db.table("organizations").select("id").eq("id", org_id).execute()
        if not check.data:
            raise not_found("Organization", org_id)

        db.table("organizations").delete().eq("id", org_id).execute()
        logger.info(f"Organization deleted: {org_id}")
        return APIResponse(
            success=True,
            message="Organization deleted.",
        )
    except Exception as exc:
        if hasattr(exc, "status_code"):
            raise
        logger.error(f"delete_organization error: {exc}")
        raise internal_error(str(exc))
