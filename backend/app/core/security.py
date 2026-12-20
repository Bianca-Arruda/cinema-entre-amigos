import hmac

from fastapi import Header, HTTPException, status

from app.core.config import settings


def validate_host_password(password: str | None) -> None:
    configured_password = settings.HOST_ACCESS_PASSWORD

    if (
        not isinstance(password, str)
        or not password
        or not hmac.compare_digest(password, configured_password)
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito ao anfitrião.",
        )


def require_host_access(
    x_host_password: str | None = Header(
        default=None,
        alias="X-Host-Password",
    ),
) -> None:
    validate_host_password(x_host_password)