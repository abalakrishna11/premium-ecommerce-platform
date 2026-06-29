"""Root URL configuration for the Luxury E-Commerce backend."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.views.generic import TemplateView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView, TokenVerifyView

from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView


api_v1 = [
    path("", include("accounts.urls")),
    path("", include("categories.urls")),
    path("", include("brands.urls")),
    path("", include("products.urls")),
    path("", include("cart.urls")),
    path("", include("wishlist.urls")),
    path("", include("orders.urls")),
    path("", include("payments.urls")),
    path("", include("reviews.urls")),
    path("", include("notifications.urls")),
    path("", include("blogs.urls")),
    path("", include("analytics.urls")),
    path("", include("dashboard.urls")),
    # JWT auth
    path("auth/login/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/verify/", TokenVerifyView.as_view(), name="token_verify"),
    # schema
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger"),
]


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include((api_v1, "api"), namespace="api")),
]

# Static + media MUST come before the SPA catch-all so that /static/admin/...
# (Django admin CSS/JS) is served by Django, not swallowed by the SPA route.
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Frontend SPA (HTML/CSS/JS) — catch-all, MUST be last
urlpatterns += [path("", include("frontend.urls"))]
