"""cart — Cart + CartItem. One active cart per user (guest carts via session key)."""
import uuid

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from products.models import Product, ProductVariant


class Cart(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                             null=True, blank=True, related_name="carts")
    session_key = models.CharField(max_length=80, blank=True, db_index=True)
    is_active = models.BooleanField(default=True)
    coupon = models.ForeignKey("orders.Coupon", on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"Cart({self.user or self.session_key})"

    @property
    def item_count(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def subtotal(self):
        from decimal import Decimal
        return sum((item.line_total for item in self.items.all()), Decimal("0"))

    @property
    def discount(self):
        from decimal import Decimal
        if self.coupon and self.coupon.is_valid and self.subtotal >= self.coupon.min_purchase:
            return min(self.coupon.discount_for(self.subtotal), self.subtotal)
        return Decimal("0")

    @property
    def tax(self):
        from django.conf import settings as cfg
        from decimal import Decimal
        rate = Decimal(str(getattr(cfg, "DEFAULT_TAX_RATE", 0.08)))
        return round((self.subtotal - self.discount) * rate, 2)

    @property
    def shipping(self):
        from django.conf import settings as cfg
        from decimal import Decimal
        threshold = Decimal(str(getattr(cfg, "FREE_SHIPPING_THRESHOLD", 250.0)))
        fee = Decimal(str(getattr(cfg, "DEFAULT_SHIPPING_FEE", 25.0)))
        if self.subtotal - self.discount >= threshold or self.subtotal == 0:
            return Decimal("0")
        return fee

    @property
    def total(self):
        return self.subtotal - self.discount + self.tax + self.shipping


class CartItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    variant = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True)
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    save_for_later = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("cart", "product", "variant")
        ordering = ["-created_at"]

    @property
    def unit_price(self):
        if self.variant and self.variant.price is not None:
            return self.variant.price
        return self.product.price

    @property
    def line_total(self):
        return self.unit_price * self.quantity

    def __str__(self):
        return f"{self.quantity}x {self.product.name}"
