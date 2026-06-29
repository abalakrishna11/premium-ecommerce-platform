"""payments — Payment model + refund tracking. Multi-gateway support."""
import uuid

from django.db import models

from orders.models import Order


class Payment(models.Model):
    class Gateway(models.TextChoices):
        RAZORPAY = "razorpay", "Razorpay"
        PAYPAL = "paypal", "PayPal"
        GPAY = "gpay", "Google Pay"
        PAYTM = "paytm", "Paytm"
        PHONEPE = "phonepe", "PhonePe"
        COD = "cod", "Cash on Delivery"
        WALLET = "wallet", "Wallet"

    class Status(models.TextChoices):
        INITIATED = "initiated", "Initiated"
        PENDING = "pending", "Pending"
        SUCCESS = "success", "Success"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"
        PARTIALLY_REFUNDED = "partially_refunded", "Partially Refunded"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    payment_number = models.CharField(max_length=30, unique=True, db_index=True)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="payments")
    gateway = models.CharField(max_length=20, choices=Gateway.choices, default=Gateway.RAZORPAY)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default="USD")
    status = models.CharField(max_length=25, choices=Status.choices, default=Status.INITIATED)

    # gateway references
    gateway_order_id = models.CharField(max_length=200, blank=True)
    gateway_payment_id = models.CharField(max_length=200, blank=True)
    gateway_signature = models.CharField(max_length=300, blank=True)
    gateway_response = models.JSONField(default=dict, blank=True)

    refund_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    refund_id = models.CharField(max_length=200, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.payment_number} ({self.gateway})"

    def save(self, *args, **kwargs):
        if not self.payment_number:
            import uuid as _u
            from django.utils import timezone
            self.payment_number = f"PAY-{timezone.now().strftime('%Y%m%d')}-{str(_u.uuid4())[:6].upper()}"
        super().save(*args, **kwargs)
