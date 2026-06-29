from django.contrib import admin
from .models import Category


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "parent", "is_featured", "is_active",
                    "order", "created_at")
    list_editable = ("is_featured", "is_active", "order")
    list_filter = ("is_featured", "is_active", "parent")
    list_display_links = ("name",)
    search_fields = ("name", "slug", "description")
    prepopulated_fields = {"slug": ("name",)}
    list_per_page = 30
    fieldsets = (
        (None, {"fields": ("name", "slug", "parent", "description", "image")}),
        ("Display", {"fields": ("is_featured", "is_active", "order")}),
        ("SEO", {"fields": ("meta_title", "meta_description", "meta_keywords"),
                 "classes": ("collapse",)}),
    )
    actions = ("activate", "deactivate", "mark_featured")

    @admin.action(description="✅ Activate")
    def activate(self, request, qs):
        qs.update(is_active=True)

    @admin.action(description="⛔ Deactivate")
    def deactivate(self, request, qs):
        qs.update(is_active=False)

    @admin.action(description="⭐ Mark featured")
    def mark_featured(self, request, qs):
        qs.update(is_featured=True)
