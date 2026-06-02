"""
GrantWise — FastAPI Application Entry Point
"""
from __future__ import annotations

import logging
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.routes import organizations, opportunities
from app.utils.errors import (
    validation_exception_handler,
    http_exception_handler,
    generic_exception_handler,
)

# ── Logging setup ─────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("grantwise")


# ── Lifespan (startup / shutdown hooks) ──────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 GrantWise backend starting up...")
    logger.info(f"   Environment : {settings.APP_ENV}")
    logger.info(f"   LLM Provider: {settings.LLM_PROVIDER} / {settings.LLM_MODEL}")
    logger.info(f"   Supabase URL: {settings.SUPABASE_URL[:40]}...")
    yield
    logger.info("👋 GrantWise backend shutting down.")


# ── FastAPI app ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="GrantWise — Autonomous RFP & Grant Intelligence API",
    description=(
        "Multi-agent AI backend that analyzes RFPs, grants, and procurement "
        "tenders and recommends Apply / Reject / Escalate using LangGraph agents."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Exception handlers ────────────────────────────────────────────────────────
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(Exception, generic_exception_handler)

# ── Routers ───────────────────────────────────────────────────────────────────
API_PREFIX = "/api/v1"
app.include_router(organizations.router, prefix=API_PREFIX)
app.include_router(opportunities.router, prefix=API_PREFIX)


# ── Health & root ─────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {
        "service": "GrantWise API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
async def health():
    """Health-check endpoint for Render / Railway deployment monitors."""
    return {
        "status": "healthy",
        "environment": settings.APP_ENV,
        "llm_provider": settings.LLM_PROVIDER,
        "model": settings.LLM_MODEL,
    }
