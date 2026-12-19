import logging
from typing import Any

import firebase_admin
from fastapi import Header, HTTPException, status
from firebase_admin import auth as firebase_auth

from backend.config import get_firebase_project_id

logger = logging.getLogger(__name__)


def _ensure_firebase_initialized() -> None:
    if firebase_admin._apps:
        return
    project_id = get_firebase_project_id()
    if project_id:
        firebase_admin.initialize_app(options={"projectId": project_id})
    else:
        firebase_admin.initialize_app()


def verify_firebase_token(
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    """Verify Firebase ID token from Authorization: Bearer <token>.

    This module uses firebase-admin strictly to verify ID tokens.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please sign in with Google to continue.",
        )

    token = authorization[len("Bearer ") :].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication token. Please sign in again.",
        )

    try:
        _ensure_firebase_initialized()
        decoded = firebase_auth.verify_id_token(token)
        return {"uid": decoded.get("uid"), "email": decoded.get("email")}
    except ValueError:
        logger.warning("Firebase Admin initialization error (check FIREBASE_PROJECT_ID).")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Server authentication is not configured yet. Please contact the administrator.",
        )
    except Exception as exc:
        logger.warning("Token verification failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session expired or is invalid. Please sign in again.",
        )
