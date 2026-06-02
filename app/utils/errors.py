"""
GrantWise — Custom HTTP Exceptions & Error Handlers
"""
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import logging

logger = logging.getLogger("grantwise")


# ── Typed HTTP errors ─────────────────────────────────────────────────────────

def not_found(resource: str, id: str = "") -> HTTPException:
    detail = f"{resource} not found" + (f": {id}" if id else "")
    return HTTPException(status_code=404, detail=detail)


def bad_request(msg: str) -> HTTPException:
    return HTTPException(status_code=400, detail=msg)


def unprocessable(msg: str) -> HTTPException:
    return HTTPException(status_code=422, detail=msg)


def internal_error(msg: str) -> HTTPException:
    return HTTPException(status_code=500, detail=msg)


# ── Global exception handlers (registered on app) ────────────────────────────

async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = []
    for err in exc.errors():
        errors.append({
            "field": " -> ".join(str(e) for e in err["loc"]),
            "message": err["msg"],
            "type": err["type"],
        })
    logger.warning(f"Validation error on {request.url}: {errors}")
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "message": "Validation failed",
            "errors": errors,
        },
    )


async def http_exception_handler(request: Request, exc: HTTPException):
    logger.error(f"HTTP {exc.status_code} on {request.url}: {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": exc.detail,
            "data": None,
        },
    )


async def generic_exception_handler(request: Request, exc: Exception):
    logger.exception(f"Unhandled exception on {request.url}: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Internal server error. Please try again later.",
            "data": None,
        },
    )
