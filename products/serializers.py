"""products — serializers for Product, ProductImage, ProductVariant, Banner."""
from rest_framework import serializers

from .models import Product, ProductImage, ProductVariant, Banner


class ProductImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt_text", "order", "created_at"]

    def get_image(self, obj):
        request = self.context.get("request")
        if obj.image:
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return None


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ["id", "name", "sku", "price", "stock", "attributes", "is_active"]


class ProductListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list/grid views."""
    main_image = serializers.SerializerMethodField()
    brand = serializers.StringRelatedField()
    category = serializers.StringRelatedField()
    discount_percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "sku", "short_description", "price",
                  "compare_at_price", "discount_percent", "main_image", "brand",
                  "category", "rating", "review_count", "is_featured", "is_trending",
                  "is_new", "stock", "is_available"]

    def get_main_image(self, obj):
        request = self.context.get("request")
        img = obj.main_image
        if img:
            url = img.url
            return request.build_absolute_uri(url) if request else url
        # fallback to first gallery image
        first = obj.images.first()
        if first and first.image:
            url = first.image.url
            return request.build_absolute_uri(url) if request else url
        return None


class ProductDetailSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    brand = serializers.StringRelatedField()
    category = serializers.StringRelatedField()
    discount_percent = serializers.IntegerField(read_only=True)
    main_image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "sku", "barcode", "category", "brand",
                  "product_type", "short_description", "description", "specifications",
                  "price", "compare_at_price", "cost_price", "stock", "track_inventory",
                  "is_available", "is_featured", "is_trending", "is_new", "rating",
                  "review_count", "sales_count", "main_image", "images", "variants",
                  "video_url", "tags", "discount_percent",
                  "meta_title", "meta_description", "meta_keywords",
                  "is_active", "created_at"] + (["related"] if False else [])

    def get_main_image(self, obj):
        request = self.context.get("request")
        if obj.main_image:
            url = obj.main_image.url
            return request.build_absolute_uri(url) if request else url
        first = obj.images.first()
        if first and first.image:
            url = first.image.url
            return request.build_absolute_uri(url) if request else url
        return None


class BannerSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = Banner
        fields = ["id", "title", "subtitle", "image", "cta_text", "cta_link",
                  "placement", "order", "is_active"]

    def get_image(self, obj):
        request = self.context.get("request")
        if obj.image:
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return None
