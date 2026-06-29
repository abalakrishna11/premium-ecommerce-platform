"""categories — viewset + urls."""
from django.urls import include, path
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response

from accounts.permissions import IsAdminOrReadOnly
from accounts.pagination import StandardPagination
from .models import Category
from .serializers import CategorySerializer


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


router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")

urlpatterns = [
    path("", include(router.urls)),
    path("categories/roots/", CategoryViewSet.as_view({"get": "roots"}), name="category-roots"),
]
