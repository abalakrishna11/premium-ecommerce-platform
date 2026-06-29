"""frontend — serves the HTML/CSS/JS SPA + SEO endpoints."""
from django.urls import path
from django.views.generic import TemplateView, RedirectView


class SPAView(TemplateView):
    """Serves the single-page app shell for every non-API route."""
    template_name = "index.html"


urlpatterns = [
    # SEO files served at root
    path("robots.txt", TemplateView.as_view(template_name="robots.txt",
                                            content_type="text/plain"), name="robots"),
    path("sitemap.xml", TemplateView.as_view(template_name="sitemap.xml",
                                             content_type="application/xml"), name="sitemap"),
    # SPA catch-all (must be last in root urls after /api and /admin)
    path("<path:route>", SPAView.as_view(), name="spa-route"),
    path("", SPAView.as_view(), name="spa-home"),
]
