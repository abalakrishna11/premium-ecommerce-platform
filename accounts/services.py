"""accounts — services: OTP, password reset tokens, audit logging."""
import secrets

from django.core.cache import cache
from django.utils import timezone

from .models import User, AuditLog


def _otp_key(email: str) -> str:
    return f"otp:{email}"


def generate_otp(user: User) -> str:
    """Create a 6-digit OTP, cache it for 10 minutes, and return it."""
    code = f"{secrets.randbelow(1_000_000):06d}"
    cache.set(_otp_key(user.email), {"code": code, "user_id": str(user.id)}, timeout=600)
    return code


def verify_otp(email: str, code: str) -> bool:
    data = cache.get(_otp_key(email))
    if not data or data.get("code") != code:
        return False
    cache.delete(_otp_key(email))
    User.objects.filter(email=email).update(email_verified=True)
    return True


def make_password_reset_token(user: User) -> str:
    token = secrets.token_urlsafe(32)
    cache.set(f"reset:{token}", str(user.id), timeout=1800)
    return token


def consume_password_reset_token(token: str):
    user_id = cache.get(f"reset:{token}")
    if not user_id:
        return None
    cache.delete(f"reset:{token}")
    return User.objects.filter(id=user_id).first()


def log_audit(user, action: str, target: str = "", ip=None, metadata=None):
    AuditLog.objects.create(
        user=user, action=action, target=target,
        ip_address=ip, metadata=metadata or {},
    )
