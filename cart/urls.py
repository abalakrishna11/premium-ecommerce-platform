"""cart — serializer + viewset with add/update/remove/coupon actions."""
from django.urls import include, path
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response

from products.models import Product, ProductVariant
from products.serializers import ProductListSerializer
from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)
    variant_name = serializers.CharField(source="variant.name", read_only=True)
    unit_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    line_total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ["id", "product", "variant_name", "quantity", "unit_price",
                  "line_total", "save_for_later", "created_at"]


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    item_count = serializers.IntegerField(read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    discount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    tax = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    shipping = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Cart
        fields = ["id", "items", "item_count", "subtotal", "discount", "tax",
                  "shipping", "total", "created_at", "updated_at"]


def _get_or_create_cart(request):
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user, is_active=True)
        return cart
    # Guest: ensure a session exists so we can key the cart.
    sk = request.session.session_key
    if not sk:
        request.session["_guest"] = True          # force non-empty
        request.session.save()                      # persists + assigns a key
        sk = request.session.session_key
    cart, _ = Cart.objects.get_or_create(
        session_key=sk, is_active=True, defaults={"user": None})
    return cart


class CartViewSet(viewsets.ViewSet):
    """Cart endpoints: GET current cart, POST add, PATCH update, DELETE remove."""

    permission_classes = [AllowAny]

    def list(self, request):
        cart = _get_or_create_cart(request)
        return Response(CartSerializer(cart, context={"request": request}).data)

    @action(detail=False, methods=["post"], url_path="add")
    def add(self, request):
        cart = _get_or_create_cart(request)
        product_id = request.data.get("product_id")
        variant_id = request.data.get("variant_id")
        quantity = int(request.data.get("quantity", 1))
        try:
            product = Product.objects.get(id=product_id, is_active=True, is_deleted=False)
        except Product.DoesNotExist:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        variant = None
        if variant_id:
            variant = ProductVariant.objects.filter(id=variant_id, product=product).first()
        item, created = CartItem.objects.get_or_create(
            cart=cart, product=product, variant=variant,
            defaults={"quantity": quantity},
        )
        if not created:
            item.quantity += quantity
            item.save()
        return Response(CartSerializer(cart, context={"request": request}).data)

    @action(detail=False, methods=["post"], url_path="update")
    def update_item(self, request):
        cart = _get_or_create_cart(request)
        item_id = request.data.get("item_id")
        quantity = int(request.data.get("quantity", 1))
        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
        except CartItem.DoesNotExist:
            return Response({"detail": "Item not in cart."}, status=status.HTTP_404_NOT_FOUND)
        if quantity <= 0:
            item.delete()
        else:
            item.quantity = quantity
            item.save()
        return Response(CartSerializer(cart, context={"request": request}).data)

    @action(detail=False, methods=["post"], url_path="remove")
    def remove(self, request):
        cart = _get_or_create_cart(request)
        item_id = request.data.get("item_id")
        CartItem.objects.filter(id=item_id, cart=cart).delete()
        return Response(CartSerializer(cart, context={"request": request}).data)

    @action(detail=False, methods=["post"], url_path="save-for-later")
    def save_for_later(self, request):
        cart = _get_or_create_cart(request)
        item_id = request.data.get("item_id")
        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
        except CartItem.DoesNotExist:
            return Response({"detail": "Item not in cart."}, status=status.HTTP_404_NOT_FOUND)
        item.save_for_later = True
        item.save()
        return Response(CartSerializer(cart, context={"request": request}).data)

    @action(detail=False, methods=["post"], url_path="apply-coupon")
    def apply_coupon(self, request):
        from orders.models import Coupon
        cart = _get_or_create_cart(request)
        code = (request.data.get("code") or "").strip()
        try:
            coupon = Coupon.objects.get(code__iexact=code)
        except Coupon.DoesNotExist:
            return Response({"detail": "Invalid coupon code."}, status=status.HTTP_400_BAD_REQUEST)
        if not coupon.is_valid or cart.subtotal < coupon.min_purchase:
            return Response({"detail": "Coupon not applicable."}, status=status.HTTP_400_BAD_REQUEST)
        cart.coupon = coupon
        cart.save()
        return Response(CartSerializer(cart, context={"request": request}).data)

    @action(detail=False, methods=["post"], url_path="clear")
    def clear(self, request):
        cart = _get_or_create_cart(request)
        cart.items.all().delete()
        cart.coupon = None
        cart.save()
        return Response(CartSerializer(cart, context={"request": request}).data)


urlpatterns = [
    path("cart/", CartViewSet.as_view({"get": "list"}), name="cart"),
    path("cart/add/", CartViewSet.as_view({"post": "add"}), name="cart-add"),
    path("cart/update/", CartViewSet.as_view({"post": "update_item"}), name="cart-update"),
    path("cart/remove/", CartViewSet.as_view({"post": "remove"}), name="cart-remove"),
    path("cart/save-for-later/", CartViewSet.as_view({"post": "save_for_later"}), name="cart-save"),
    path("cart/apply-coupon/", CartViewSet.as_view({"post": "apply_coupon"}), name="cart-coupon"),
    path("cart/clear/", CartViewSet.as_view({"post": "clear"}), name="cart-clear"),
]
