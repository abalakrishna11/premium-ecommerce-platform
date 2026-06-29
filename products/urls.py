"""products — viewsets, filters, search, banners, URLs."""
import django_filters
from django.urls import include, path
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response

from accounts.permissions import IsAdminOrReadOnly
from accounts.pagination import StandardPagination, LargePagination
from .models import Product, Banner
from .serializers import (
    ProductListSerializer, ProductDetailSerializer, BannerSerializer,
)


class ProductFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(field_name="category__slug")
    brand = django_filters.CharFilter(field_name="brand__slug")
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")
    min_rating = django_filters.NumberFilter(field_name="rating", lookup_expr="gte")
    color = django_filters.CharFilter(field_name="variants__attributes", lookup_expr="contains")
    size = django_filters.CharFilter(field_name="variants__attributes", lookup_expr="contains")
    tag = django_filters.CharFilter(field_name="tags", lookup_expr="icontains")

    class Meta:
        model = Product
        fields = ["is_featured", "is_trending", "is_new",
                  "is_available", "product_type"]


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only product catalog with filters, search, ordering, pagination."""
    queryset = (Product.objects.filter(is_deleted=False, is_active=True)
                .select_related("brand", "category").prefetch_related("images", "variants"))
    permission_classes = [AllowAny]
    pagination_class = LargePagination
    filterset_class = ProductFilter
    filter_backends = [django_filters.rest_framework.DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ["name", "short_description", "description", "sku", "tags", "brand__name", "category__name"]
    ordering_fields = ["price", "created_at", "rating", "sales_count", "name"]
    ordering = ["-created_at"]
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductListSerializer

    @action(detail=False, methods=["get"])
    def featured(self, request):
        qs = self.get_queryset().filter(is_featured=True)[:12]
        return Response(ProductListSerializer(qs, many=True, context={"request": request}).data)

    @action(detail=False, methods=["get"])
    def trending(self, request):
        qs = self.get_queryset().filter(is_trending=True)[:12]
        return Response(ProductListSerializer(qs, many=True, context={"request": request}).data)

    @action(detail=False, methods=["get"])
    def new(self, request):
        qs = self.get_queryset().filter(is_new=True)[:12]
        return Response(ProductListSerializer(qs, many=True, context={"request": request}).data)

    @action(detail=True, methods=["get"])
    def related(self, request, slug=None):
        product = self.get_object()
        qs = self.get_queryset().filter(category=product.category).exclude(id=product.id)[:6]
        return Response(ProductListSerializer(qs, many=True, context={"request": request}).data)


class BannerViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Banner.objects.filter(is_active=True)
    serializer_class = BannerSerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filterset_fields = ["placement"]


router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("banners", BannerViewSet, basename="banner")

# Global search aggregates products + categories + brands
from rest_framework.views import APIView  # noqa: E402


class SearchView(APIView):
    """GET /api/search/?q=...  -> aggregated results."""

    permission_classes = [AllowAny]

    def get(self, request):
        from categories.models import Category
        from brands.models import Brand
        q = request.query_params.get("q", "").strip()
        if not q:
            return Response({"products": [], "categories": [], "brands": [], "suggestions": []})
        products = (Product.objects.filter(is_deleted=False, is_active=True,
                                           name__icontains=q)[:8])
        cats = Category.objects.filter(is_active=True, name__icontains=q)[:5]
        brands = Brand.objects.filter(is_active=True, name__icontains=q)[:5]
        return Response({
            "query": q,
            "products": ProductListSerializer(products, many=True, context={"request": request}).data,
            "categories": [{"id": str(c.id), "name": c.name, "slug": c.slug} for c in cats],
            "brands": [{"id": str(b.id), "name": b.name, "slug": b.slug} for b in brands],
            "suggestions": [p.name for p in products[:5]],
        })


urlpatterns = [
    path("", include(router.urls)),
    path("products/featured/", ProductViewSet.as_view({"get": "featured"}), name="product-featured"),
    path("products/trending/", ProductViewSet.as_view({"get": "trending"}), name="product-trending"),
    path("products/new/", ProductViewSet.as_view({"get": "new"}), name="product-new"),
    path("search/", SearchView.as_view(), name="search"),
]
