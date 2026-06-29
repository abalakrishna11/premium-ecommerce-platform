"""wishlist — serializer + views + urls. One APIView per action."""
from django.urls import path
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product
from cart.models import Cart, CartItem
from .models import Wishlist, WishlistItem


class WishlistItemSerializer(serializers.ModelSerializer):
    product = serializers.SerializerMethodField()

    class Meta:
        model = WishlistItem
        fields = ["id", "product", "added_at"]

    def get_product(self, obj):
        from products.serializers import ProductListSerializer
        return ProductListSerializer(obj.product, context=self.context).data


class WishlistSerializer(serializers.ModelSerializer):
    items = WishlistItemSerializer(many=True, read_only=True)

    class Meta:
        model = Wishlist
        fields = ["id", "name", "is_default", "items", "created_at", "updated_at"]


def _get_wishlist(user):
    wl, _ = Wishlist.objects.get_or_create(user=user, is_default=True,
                                           defaults={"name": "My Wishlist"})
    return wl


def _serialize(wl, request):
    return WishlistSerializer(wl, context={"request": request}).data


class WishlistListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(_serialize(_get_wishlist(request.user), request))


class WishlistAddView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        wl = _get_wishlist(request.user)
        pid = request.data.get("product_id")
        product = Product.objects.filter(id=pid, is_active=True, is_deleted=False).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        _, created = WishlistItem.objects.get_or_create(wishlist=wl, product=product)
        return Response(_serialize(wl, request),
                        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class WishlistRemoveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        wl = _get_wishlist(request.user)
        pid = request.data.get("product_id")
        WishlistItem.objects.filter(wishlist=wl, product_id=pid).delete()
        return Response(_serialize(wl, request))


class WishlistMoveToCartView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        wl = _get_wishlist(request.user)
        pid = request.data.get("product_id")
        item = WishlistItem.objects.filter(wishlist=wl, product_id=pid).first()
        if not item:
            return Response({"detail": "Not in wishlist."}, status=status.HTTP_404_NOT_FOUND)
        cart, _ = Cart.objects.get_or_create(user=request.user, is_active=True)
        ci, created = CartItem.objects.get_or_create(cart=cart, product=item.product,
                                                     variant=None, defaults={"quantity": 1})
        if not created:
            ci.quantity += 1
            ci.save()
        item.delete()
        return Response({"detail": "Moved to cart.", "wishlist": _serialize(wl, request)})


urlpatterns = [
    path("wishlist/", WishlistListView.as_view(), name="wishlist"),
    path("wishlist/add/", WishlistAddView.as_view(), name="wishlist-add"),
    path("wishlist/remove/", WishlistRemoveView.as_view(), name="wishlist-remove"),
    path("wishlist/move-to-cart/", WishlistMoveToCartView.as_view(), name="wishlist-move"),
]
