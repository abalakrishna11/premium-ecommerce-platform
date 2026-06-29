from django.contrib import admin
from .models import Brand


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "country", "is_featured", "is_active", "created_at")
    list_editable = ("is_featured", "is_active")
    list_filter = ("is_featured", "is_active", "country")
    list_display_links = ("name",)
    search_fields = ("name", "slug", "description", "country")
    prepopulated_fields = {"slug": ("name",)}
    fieldsets = (
        (None, {"fields": ("name", "slug", "description", "logo")}),
        ("Origin", {"fields": ("country", "website")}),
        ("Display", {"fields": ("is_featured", "is_active")}),
        ("SEO", {"fields": ("meta_title", "meta_description"),
                 "classes": ("collapse",)}),
    )
    actions = ("activate", "deactivate")

    @admin.action(description="✅ Activate")
    def activate(self, request, qs):
        qs.update(is_active=True)

    @admin.action(description="⛔ Deactivate")
    def deactivate(self, request, qs):
        qs.update(is_active=False)
