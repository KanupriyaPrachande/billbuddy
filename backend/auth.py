import logging
from typing import Any

from fastapi import Header, HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from backend.config import get_firebase_project_id

logger = logging.getLogger(__name__)
_request = google_requests.Request()


def verify_firebase_token(
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    """Verify Firebase ID token from Authorization: Bearer <token>."""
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

    project_id = get_firebase_project_id()
    if not project_id:
        logger.warning("FIREBASE_PROJECT_ID is not configured.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Server authentication is not configured yet. Please contact the administrator.",
        )

    try:
        claims = id_token.verify_firebase_token(token, _request, audience=project_id)
        expected_iss = "https://securetoken.google.com/" + project_id
        if claims.get("iss") != expected_iss:
            raise ValueError("Invalid issuer")
        uid = claims.get("uid") or claims.get("sub")
        if not uid:
            raise ValueError("Missing uid")
        return {"uid": uid, "email": claims.get("email")}
    except Exception as exc:
        logger.warning("Token verification failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session expired or is invalid. Please sign in again.",
        )
