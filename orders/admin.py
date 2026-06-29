from django.contrib import admin
from django.utils import timezone
from .models import Coupon, Order, OrderItem, OrderTimeline


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product_name", "product_sku", "unit_price", "quantity", "line_total")


class OrderTimelineInline(admin.TabularInline):
    model = OrderTimeline
    extra = 1
    readonly_fields = ("created_at",)
    fields = ("status", "note", "location", "created_at")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "user", "status", "total", "is_paid",
                    "created_at", "delivered_at")
    list_filter = ("status", "is_paid", "created_at")
    list_editable = ("status",)
    list_display_links = ("order_number",)
    search_fields = ("order_number", "user__email", "customer_note")
    date_hierarchy = "created_at"
    inlines = [OrderItemInline, OrderTimelineInline]
    readonly_fields = ("order_number", "subtotal", "discount", "tax",
                       "shipping_fee", "total", "created_at", "updated_at",
                       "paid_at", "shipped_at", "delivered_at", "cancelled_at",
                       "ip_address")
    fieldsets = (
        ("Order", {"fields": ("order_number", "user", "status", "is_paid")}),
        ("Customer", {"fields": ("shipping_address", "billing_address",
                                  "customer_note", "admin_note")}),
        ("Totals", {"fields": ("subtotal", "discount", "tax", "shipping_fee",
                                "total", "coupon"),
                     "classes": ("collapse",)}),
        ("Timeline", {"fields": ("paid_at", "shipped_at", "delivered_at",
                                  "cancelled_at", "ip_address"),
                      "classes": ("collapse",)}),
    )
    actions = ("mark_confirmed", "mark_shipped", "mark_delivered", "mark_cancelled")

    @admin.action(description="✅ Mark as confirmed")
    def mark_confirmed(self, request, qs):
        qs.update(status="confirmed")
        for o in qs:
            OrderTimeline.objects.create(order=o, status="confirmed",
                                         note="Marked confirmed in admin")

    @admin.action(description="🚚 Mark as shipped")
    def mark_shipped(self, request, qs):
        qs.update(status="shipped", shipped_at=timezone.now())
        for o in qs:
            OrderTimeline.objects.create(order=o, status="shipped", note="Shipped")

    @admin.action(description="📦 Mark as delivered")
    def mark_delivered(self, request, qs):
        qs.update(status="delivered", delivered_at=timezone.now())
        for o in qs:
            OrderTimeline.objects.create(order=o, status="delivered", note="Delivered")

    @admin.action(description="❌ Cancel selected")
    def mark_cancelled(self, request, qs):
        qs.update(status="cancelled", cancelled_at=timezone.now())


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "discount_value", "min_purchase",
                    "max_discount", "usage_limit", "used_count", "is_active")
    list_editable = ("is_active", "discount_value", "min_purchase")
    list_filter = ("discount_type", "is_active")
    list_display_links = ("code",)
    search_fields = ("code", "description")
    fieldsets = (
        (None, {"fields": ("code", "description", "is_active")}),
        ("Discount", {"fields": ("discount_type", "discount_value",
                                  "min_purchase", "max_discount")}),
        ("Usage", {"fields": ("usage_limit", "used_count")}),
        ("Schedule", {"fields": ("starts_at", "ends_at")}),
    )
    readonly_fields = ("used_count",)
    actions = ("activate", "deactivate")

    @admin.action(description="✅ Activate")
    def activate(self, request, qs):
        qs.update(is_active=True)

    @admin.action(description="⛔ Deactivate")
    def deactivate(self, request, qs):
        qs.update(is_active=False)


@admin.register(OrderTimeline)
class OrderTimelineAdmin(admin.ModelAdmin):
    list_display = ("order", "status", "note", "location", "created_at")
    list_filter = ("status",)
    search_fields = ("order__order_number", "note")
    readonly_fields = ("created_at",)
