"""Django admin — comprehensive product management.

All product attributes are editable: inline list editing for quick changes,
organized fieldsets for the detail form, bulk actions, and standalone
registration for ProductImage / ProductVariant for direct management.
"""
from django.contrib import admin
from django.utils.html import format_html
from .models import Product, ProductImage, ProductVariant, Banner


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    readonly_fields = ("created_at",)
    fields = ("image", "alt_text", "order", "created_at")


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1
    fields = ("name", "sku", "price", "stock", "attributes", "is_active")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    # ---- List view ----
    list_display = (
        "name", "sku", "brand", "category", "price",
        "compare_at_price", "stock", "rating", "review_count",
        "is_featured", "is_trending", "is_new", "is_active", "is_available",
    )
    list_editable = (
        "price", "compare_at_price", "stock",
        "is_featured", "is_trending", "is_new", "is_active", "is_available",
    )
    list_filter = (
        "is_featured", "is_trending", "is_new", "is_active", "is_available",
        "product_type", "category", "brand",
    )
    list_display_links = ("name",)
    search_fields = ("name", "sku", "slug", "barcode", "description", "tags")
    prepopulated_fields = {"slug": ("name",)}
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
    list_per_page = 25
    list_max_show_all = 200
    show_full_result_count = True
    save_as = True
    save_on_top = True

    # ---- Detail form organization ----
    fieldsets = (
        ("Product Identity", {
            "fields": ("name", "slug", "sku", "barcode",
                       "category", "brand", "product_type"),
        }),
        ("Description", {
            "fields": ("short_description", "description", "specifications", "tags"),
        }),
        ("Pricing & Inventory", {
            "fields": ("price", "compare_at_price", "cost_price",
                       "stock", "track_inventory", "is_available"),
            "classes": ("wide",),
        }),
        ("Merchandising", {
            "fields": ("is_featured", "is_trending", "is_new",
                       "rating", "review_count", "sales_count"),
            "classes": ("collapse",),
        }),
        ("Media", {
            "fields": ("main_image", "video_url"),
            "classes": ("wide",),
        }),
        ("SEO", {
            "fields": ("meta_title", "meta_description", "meta_keywords"),
            "classes": ("collapse",),
        }),
        ("Lifecycle", {
            "fields": ("is_active", "is_deleted"),
            "classes": ("collapse",),
        }),
    )
    inlines = [ProductImageInline, ProductVariantInline]
    readonly_fields = ("rating", "review_count", "sales_count")

    # ---- Bulk actions ----
    actions = (
        "activate_products", "deactivate_products", "mark_featured",
        "unmark_featured", "mark_trending", "mark_new", "unmark_new",
    )

    @admin.action(description="✅ Activate selected products")
    def activate_products(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f"{updated} product(s) activated.")

    @admin.action(description="⛔ Deactivate selected products")
    def deactivate_products(self, request, queryset):
        updated = queryset.update(is_active=False)
        self.message_user(request, f"{updated} product(s) deactivated.")

    @admin.action(description="⭐ Mark as featured")
    def mark_featured(self, request, queryset):
        queryset.update(is_featured=True)
        self.message_user(request, f"{queryset.count()} product(s) marked featured.")

    @admin.action(description="☆ Remove featured")
    def unmark_featured(self, request, queryset):
        queryset.update(is_featured=False)

    @admin.action(description="🔥 Mark as trending")
    def mark_trending(self, request, queryset):
        queryset.update(is_trending=True)

    @admin.action(description="✨ Mark as new")
    def mark_new(self, request, queryset):
        queryset.update(is_new=True)

    @admin.action(description="Unmark new")
    def unmark_new(self, request, queryset):
        queryset.update(is_new=False)


@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "alt_text", "order", "created_at")
    list_filter = ("created_at",)
    search_fields = ("product__name", "alt_text")
    list_editable = ("order", "alt_text")
    raw_id_fields = ("product",)


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ("product", "name", "sku", "price", "stock", "is_active", "created_at")
    list_filter = ("is_active", "created_at")
    search_fields = ("product__name", "name", "sku")
    list_editable = ("price", "stock", "is_active")
    raw_id_fields = ("product",)


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    list_display = ("title", "placement", "order", "is_active",
                    "starts_at", "ends_at", "created_at")
    list_filter = ("placement", "is_active")
    list_editable = ("order", "is_active", "placement")
    search_fields = ("title", "subtitle")
    fieldsets = (
        (None, {"fields": ("title", "subtitle", "image")}),
        ("Call to action", {"fields": ("cta_text", "cta_link")}),
        ("Placement & schedule", {
            "fields": ("placement", "order", "is_active", "starts_at", "ends_at")}),
    )
    ordering = ("order", "-created_at")
