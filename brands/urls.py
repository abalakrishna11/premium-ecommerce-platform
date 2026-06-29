"""brands — serializer + viewset + urls."""
from django.urls import include, path
from rest_framework import serializers, viewsets
from rest_framework.routers import DefaultRouter

from accounts.permissions import IsAdminOrReadOnly
from accounts.pagination import StandardPagination
from .models import Brand


class BrandSerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Brand
        fields = ["id", "name", "slug", "description", "logo", "country",
                  "website", "is_featured", "is_active", "product_count",
                  "meta_title", "meta_description", "created_at"]

    def get_product_count(self, obj):
        return obj.products.filter(is_active=True, is_deleted=False).count()


class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.filter(is_deleted=False)
    serializer_class = BrandSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = StandardPagination
    lookup_field = "slug"
    filterset_fields = ["is_featured", "is_active", "country"]
    search_fields = ["name", "description", "country"]
    ordering_fields = ["name", "created_at"]


router = DefaultRouter()
router.register("brands", BrandViewSet, basename="brand")

urlpatterns = [path("", include(router.urls))]
