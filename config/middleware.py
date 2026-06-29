"""Custom middleware — exempts /api/ from CSRF (JWT-based, not session-based)."""
from django.utils.deprecation import MiddlewareMixin


class DisableCSRFForAPI(MiddlewareMixin):
    """DRF API endpoints use JWT authentication, not session/CSRF.
    Exempt all /api/ paths from CSRF validation so the SPA can POST
    without sending a CSRF token. Session-based Django admin (at /admin/)
    still has full CSRF protection.
    """

    def process_request(self, request):
        if request.path.startswith("/api/"):
            getattr(request, "_dont_enforce_csrf_checks", True)
            request._dont_enforce_csrf_checks = True
