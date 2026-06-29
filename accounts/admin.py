from django.contrib import admin
from .models import User, Profile, Address, AuditLog


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("email", "full_name", "role", "is_active", "email_verified", "created_at")
    list_filter = ("role", "is_active", "email_verified")
    search_fields = ("email", "full_name")
    ordering = ("-created_at",)


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "wallet_balance", "loyalty_points", "created_at")
    search_fields = ("user__email",)


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ("user", "full_name", "city", "country", "is_default", "address_type")
    list_filter = ("address_type", "is_default", "country")
    search_fields = ("user__email", "full_name", "city")


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("user", "action", "target", "ip_address", "created_at")
    list_filter = ("action",)
    search_fields = ("user__email", "action", "target")
