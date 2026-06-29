from django.contrib import admin
from .models import Cart, CartItem


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "session_key", "is_active", "item_count", "updated_at")
    list_filter = ("is_active",)


@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
    list_display = ("cart", "product", "variant", "quantity", "save_for_later", "created_at")
    list_filter = ("save_for_later",)
    search_fields = ("product__name",)
