from django.contrib import admin
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("payment_number", "order", "gateway", "amount", "status", "created_at")
    list_filter = ("gateway", "status")
    search_fields = ("payment_number", "order__order_number", "gateway_payment_id")
    readonly_fields = ("payment_number",)
