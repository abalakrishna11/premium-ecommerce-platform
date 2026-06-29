"""orders — serializer + order creation service + viewset + urls."""
from django.urls import include, path
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response
from django.utils import timezone

from accounts.models import Address
from cart.models import Cart
from .models import Order, OrderItem, OrderTimeline, Coupon


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["id", "product_name", "product_sku", "unit_price", "quantity", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    timeline = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ["id", "order_number", "status", "subtotal", "discount", "tax",
                  "shipping_fee", "total", "is_paid", "coupon", "customer_note",
                  "shipping_address", "billing_address", "items", "timeline",
                  "paid_at", "shipped_at", "delivered_at", "created_at"]

    def get_timeline(self, obj):
        return [{"status": t.status, "note": t.note, "location": t.location,
                 "created_at": t.created_at.isoformat()} for t in obj.timeline.all()]


class CouponSerializer(serializers.ModelSerializer):
    is_valid = serializers.BooleanField(read_only=True)

    class Meta:
        model = Coupon
        fields = ["id", "code", "description", "discount_type", "discount_value",
                  "min_purchase", "max_discount", "usage_limit", "used_count",
                  "is_active", "is_valid", "starts_at", "ends_at"]


class CreateOrderSerializer(serializers.Serializer):
    shipping_address_id = serializers.UUIDField()
    billing_address_id = serializers.UUIDField(required=False)
    coupon_code = serializers.CharField(required=False, allow_blank=True)
    customer_note = serializers.CharField(required=False, allow_blank=True)
    payment_method = serializers.CharField(required=False, default="cod")


class OrderService:
    """Creates an order from the user's active cart."""

    @staticmethod
    def create_from_cart(user, data):
        try:
            cart = Cart.objects.get(user=user, is_active=True)
        except Cart.DoesNotExist:
            raise ValueError("Cart is empty.")
        if not cart.items.exists():
            raise ValueError("Cart is empty.")

        try:
            ship = Address.objects.get(id=data["shipping_address_id"], user=user)
        except Address.DoesNotExist:
            raise ValueError("Invalid shipping address.")
        bill_id = data.get("billing_address_id") or data["shipping_address_id"]
        bill = Address.objects.filter(id=bill_id, user=user).first() or ship

        coupon = None
        if data.get("coupon_code"):
            coupon = Coupon.objects.filter(code__iexact=data["coupon_code"]).first()
            if not (coupon and coupon.is_valid and cart.subtotal >= coupon.min_purchase):
                raise ValueError("Coupon not applicable.")

        order = Order.objects.create(
            user=user,
            shipping_address=AddressSerializerLite(ship).data,
            billing_address=AddressSerializerLite(bill).data,
            subtotal=cart.subtotal,
            discount=cart.discount if (coupon and cart.coupon == coupon) else 0,
            tax=cart.tax,
            shipping_fee=cart.shipping,
            total=cart.total,
            coupon=coupon,
            customer_note=data.get("customer_note", ""),
        )
        for item in cart.items.all():
            OrderItem.objects.create(
                order=order, product=item.product, variant=item.variant,
                product_name=item.product.name, product_sku=item.product.sku,
                unit_price=item.unit_price, quantity=item.quantity,
            )
        OrderTimeline.objects.create(order=order, status=Order.Status.PENDING,
                                     note="Order placed")
        # decrement stock
        for item in cart.items.all():
            if item.product.track_inventory:
                item.product.stock = max(0, item.product.stock - item.quantity)
                item.product.save()
        if coupon:
            coupon.used_count += 1
            coupon.save()
        # clear cart
        cart.items.all().delete()
        cart.coupon = None
        cart.save()
        return order


# lightweight address serializer for snapshots
from accounts.models import Address as _Addr
from rest_framework import serializers as _s


class AddressSerializerLite(_s.ModelSerializer):
    class Meta:
        model = _Addr
        fields = ["full_name", "phone", "line1", "line2", "city", "state",
                  "postal_code", "country", "address_type"]


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None  # orders list usually short; could paginate
    http_method_names = ["get", "post", "patch"]

    def get_queryset(self):
        qs = Order.objects.filter(is_deleted=False)
        if self.request.user.role not in ("admin", "super_admin", "staff"):
            qs = qs.filter(user=self.request.user)
        return qs

    def create(self, request, *args, **kwargs):
        ser = CreateOrderSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            order = OrderService.create_from_cart(request.user, ser.validated_data)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status not in (Order.Status.PENDING, Order.Status.CONFIRMED):
            return Response({"detail": "Cannot cancel this order."}, status=status.HTTP_400_BAD_REQUEST)
        order.status = Order.Status.CANCELLED
        order.cancelled_at = timezone.now()
        order.save()
        OrderTimeline.objects.create(order=order, status=Order.Status.CANCELLED, note="Cancelled by customer")
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def track(self, request, pk=None):
        order = self.get_object()
        return Response({"order_number": order.order_number, "status": order.status,
                         "timeline": OrderSerializer(order).data["timeline"]})


class CouponViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = CouponSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None
    search_fields = ["code", "description"]


router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")
router.register("coupons", CouponViewSet, basename="coupon")

urlpatterns = [
    path("", include(router.urls)),
    path("orders/create/", OrderViewSet.as_view({"post": "create"}), name="order-create"),
]
