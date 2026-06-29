"""products — Product, ProductImage, ProductVariant, Banner.

UUID + SKU + slug + barcode + inventory + variants + SEO + soft delete.
"""
import uuid

from django.core.validators import MinValueValidator
from django.db import models
from django.utils.text import slugify

from brands.models import Brand
from categories.models import Category


class Product(models.Model):
    class ProductType(models.TextChoices):
        PHYSICAL = "physical", "Physical"
        DIGITAL = "digital", "Digital"
        SERVICE = "service", "Service"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=240, unique=True, blank=True)
    sku = models.CharField(max_length=60, unique=True)
    barcode = models.CharField(max_length=60, blank=True)

    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name="products")
    brand = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, related_name="products")

    product_type = models.CharField(max_length=20, choices=ProductType.choices, default=ProductType.PHYSICAL)
    short_description = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)
    specifications = models.JSONField(default=dict, blank=True)

    price = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)])
    compare_at_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    # inventory
    stock = models.PositiveIntegerField(default=0)
    track_inventory = models.BooleanField(default=True)
    is_available = models.BooleanField(default=True)

    # merchandising flags
    is_featured = models.BooleanField(default=False)
    is_trending = models.BooleanField(default=False)
    is_new = models.BooleanField(default=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    review_count = models.PositiveIntegerField(default=0)
    sales_count = models.PositiveIntegerField(default=0)

    # media
    main_image = models.ImageField(upload_to="products/", blank=True, null=True)
    video_url = models.URLField(blank=True)

    # tags as simple comma-separated; kept light for SQLite compatibility
    tags = models.CharField(max_length=500, blank=True)

    # SEO
    meta_title = models.CharField(max_length=200, blank=True)
    meta_description = models.TextField(blank=True)
    meta_keywords = models.CharField(max_length=300, blank=True)

    # lifecycle
    is_deleted = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["slug"]), models.Index(fields=["sku"])]

    def __str__(self):
        return f"{self.name} ({self.sku})"

    @property
    def discount_percent(self):
        if self.compare_at_price and self.compare_at_price > self.price:
            return round((self.compare_at_price - self.price) / self.compare_at_price * 100)
        return 0

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug = base or self.sku.lower()
            # ensure uniqueness
            qs = Product.objects.filter(slug=slug)
            if self.pk:
                qs = qs.exclude(pk=self.pk)
            if qs.exists():
                slug = f"{slug}-{str(uuid.uuid4())[:6]}"
            self.slug = slug
        super().save(*args, **kwargs)


class ProductImage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="products/gallery/")
    alt_text = models.CharField(max_length=200, blank=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "created_at"]


class ProductVariant(models.Model):
    """Size / color / material variant of a product."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    name = models.CharField(max_length=120, help_text="e.g. 'Gold / 42mm'")
    sku = models.CharField(max_length=60, blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True,
                                help_text="Override base price if set")
    stock = models.PositiveIntegerField(default=0)
    attributes = models.JSONField(default=dict, blank=True,
                                  help_text="e.g. {'color':'gold','size':'42mm'}")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.product.name} — {self.name}"


class Banner(models.Model):
    """Hero / promotional banners for the storefront."""

    class Placement(models.TextChoices):
        HERO = "hero", "Hero"
        MEGA = "mega", "Mega Banner"
        SIDEBAR = "sidebar", "Sidebar"
        COLLECTION = "collection", "Collection"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    subtitle = models.CharField(max_length=300, blank=True)
    image = models.ImageField(upload_to="banners/", blank=True, null=True)
    cta_text = models.CharField(max_length=60, default="Shop Now")
    cta_link = models.CharField(max_length=300, blank=True)
    placement = models.CharField(max_length=20, choices=Placement.choices, default=Placement.HERO)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "-created_at"]

    def __str__(self):
        return self.title
