"""categories — serializers."""
from rest_framework import serializers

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
