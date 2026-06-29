"""categories — serializer + viewset + urls."""
from django_filters import rest_framework as filters
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.permissions import IsAdminOrReadOnly
from accounts.pagination import StandardPagination
from .models import Category


class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "parent",
                  "is_featured", "order", "is_active", "product_count", "children",
                  "meta_title", "meta_description", "created_at"]

    def get_children(self, obj):
        children = obj.children.filter(is_active=True, is_deleted=False)
        return CategorySerializer(children, many=True).data

    def get_product_count(self, obj):
        return obj.products.filter(is_active=True, is_deleted=False).count()


from rest_framework import serializers  # noqa: E402


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.filter(is_deleted=False)
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = StandardPagination
    lookup_field = "slug"
    filterset_fields = ["parent", "is_featured", "is_active"]
    search_fields = ["name", "description", "slug"]
    ordering_fields = ["name", "order", "created_at"]

    @action(detail=False, methods=["get"])
    def roots(self, request):
        """Top-level categories only (for mega menu)."""
        qs = self.get_queryset().filter(parent__isnull=True, is_active=True)
        return Response(CategorySerializer(qs, many=True).data)
