"""Seed luxury e-commerce demo data: superuser, categories, brands, products,
banners, coupons, blog posts, notifications.

Run:  python manage.py seed_data
Idempotent: skips if data already exists.
"""
import decimal
from django.core.management.base import BaseCommand
from django.core.files import File
from django.utils import timezone

from accounts.models import User, Profile, Address, AuditLog
from categories.models import Category
from brands.models import Brand
from products.models import Product, ProductImage, ProductVariant, Banner
from orders.models import Coupon
from blogs.models import BlogCategory, Tag, BlogPost
from notifications.models import Notification
from reviews.models import Review


CATEGORIES = [
    ("Watches", "Timepieces of exceptional craft", True),
    ("Jewelry", "Fine jewelry & diamond pieces", True),
    ("Bags", "Handcrafted leather goods", True),
    ("Fragrances", "Signature luxury scents", False),
    ("Apparel", "Couture & ready-to-wear", False),
    ("Accessories", "Cufflinks, wallets, sunglasses", False),
]

BRANDS = [
    ("Aurum Royale", "France", True),
    ("Maison Noir", "Italy", True),
    ("Veluria", "Switzerland", True),
    ("Étoile Dorée", "France", False),
    ("Crimson & Co", "United Kingdom", False),
]

PRODUCTS = [
    ("Aurum Tourbillon 42", "Watches", "Aurum Royale", 18500, 22000, True, True),
    ("Eclipse Diamond Ring", "Jewelry", "Aurum Royale", 24500, None, True, False),
    ("Noir Heritage Tote", "Bags", "Maison Noir", 3200, 3800, False, True),
    ("Veluria Chronograph S", "Watches", "Veluria", 9800, 11500, True, True),
    ("Solstice Eau de Parfum", "Fragrances", "Étoile Dorée", 420, 520, False, True),
    ("Étoile Tennis Bracelet", "Jewelry", "Étoile Dorée", 7600, None, True, False),
    ("Crimson Oxford Shirt", "Apparel", "Crimson & Co", 380, 450, False, True),
    ("Maison Aviator Sunglasses", "Accessories", "Maison Noir", 690, 820, False, True),
    ("Aurum Gold Cufflinks", "Accessories", "Aurum Royale", 1200, 1450, True, False),
    ("Veluria Skeleton Auto", "Watches", "Veluria", 14200, 16000, True, True),
    ("Noir Weekender Duffel", "Bags", "Maison Noir", 2400, None, False, False),
    ("Étoile Pearl Drops", "Jewelry", "Étoile Dorée", 3800, 4200, False, True),
    ("Crimson Cashmere Coat", "Apparel", "Crimson & Co", 1900, 2300, True, False),
    ("Veluria Perpetual Calendar", "Watches", "Veluria", 32000, None, True, True),
    ("Aurum Noir Intense", "Fragrances", "Aurum Royale", 520, 620, False, True),
]


class Command(BaseCommand):
    help = "Seed the luxury e-commerce database with demo content."

    def handle(self, *args, **options):
        # ---- admin / demo users ----
        admin, _ = User.objects.get_or_create(
            email="admin@luxe.com",
            defaults={"full_name": "Luxe Admin", "role": "admin",
                      "is_staff": True, "is_superuser": True, "email_verified": True},
        )
        admin.set_password("admin12345")
        admin.save()
        Profile.objects.get_or_create(user=admin)

        customer, _ = User.objects.get_or_create(
            email="customer@luxe.com",
            defaults={"full_name": "Isabella Vance", "role": "customer", "email_verified": True},
        )
        customer.set_password("customer12345")
        customer.save()
        Profile.objects.get_or_create(user=customer, defaults={"wallet_balance": decimal.Decimal("1500.00"),
                                                                "loyalty_points": 2400})

        Address.objects.get_or_create(
            user=customer, is_default=True,
            defaults={"label": "Home", "full_name": "Isabella Vance",
                      "phone": "+1-555-0142", "line1": "1 Aurelia Heights",
                      "line2": "Apt 900", "city": "New York", "state": "NY",
                      "postal_code": "10001", "country": "United States"})

        self.stdout.write(self.style.SUCCESS("Users created (admin@luxe.com / customer@luxe.com)"))

        # ---- categories ----
        cat_map = {}
        for name, desc, featured in CATEGORIES:
            c, _ = Category.objects.get_or_create(
                name=name,
                defaults={"description": desc, "is_featured": featured, "is_active": True})
            cat_map[name] = c

        # ---- brands ----
        brand_map = {}
        for name, country, featured in BRANDS:
            b, _ = Brand.objects.get_or_create(
                name=name,
                defaults={"country": country, "is_featured": featured,
                          "is_active": True,
                          "description": f"{name} — a heritage house of {country}."})
            brand_map[name] = b

        # ---- products ----
        created = 0
        for name, cat, brand, price, cmp, featured, trending in PRODUCTS:
            slug_base = name.lower().replace(" ", "-")
            sku = f"LX-{slug_base[:12].upper()}"
            p, was = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name, "slug": slug_base,
                    "category": cat_map[cat], "brand": brand_map[brand],
                    "price": decimal.Decimal(price),
                    "compare_at_price": decimal.Decimal(cmp) if cmp else None,
                    "stock": (8 if price > 5000 else 40),
                    "is_featured": featured, "is_trending": trending, "is_new": True,
                    "is_active": True, "is_available": True,
                    "short_description": f"The {name} — a signature {brand} {cat.lower()} piece.",
                    "description": (
                        f"The {name} exemplifies the uncompromising craft of {brand}. "
                        "Each piece is conceived in limited numbers, finished by hand, and "
                        "presented with a certificate of authenticity. A statement of "
                        "enduring luxury, engineered to be treasured for generations."
                    ),
                    "specifications": {"material": "18k gold / sapphire crystal",
                                       "warranty": "5 years international",
                                       "origin": brand_map[brand].country},
                    "tags": f"{brand}, {cat}, luxury, {brand_map[brand].country}",
                    "rating": round(4 + (hash(name) % 10) / 10, 2),
                    "review_count": (hash(name) % 40) + 5,
                    "sales_count": (hash(name) % 300) + 20,
                })
            if was:
                created += 1
                # a couple of variants
                if "Watch" in cat or name.endswith(("42", "S", "Auto", "Calendar")):
                    ProductVariant.objects.create(product=p, name="Gold / 42mm",
                                                  sku=f"{sku}-G42",
                                                  price=price + 500,
                                                  stock=5,
                                                  attributes={"color": "gold", "size": "42mm"})
                    ProductVariant.objects.create(product=p, name="Platinum / 42mm",
                                                  sku=f"{sku}-P42",
                                                  price=price + 1200,
                                                  stock=3,
                                                  attributes={"color": "platinum", "size": "42mm"})

        self.stdout.write(self.style.SUCCESS(f"Products: {created} created / {Product.objects.count()} total"))

        # ---- banners ----
        Banner.objects.get_or_create(title="The Aurum Collection",
                                     defaults={"subtitle": "Discover timepieces forged in 18k gold",
                                               "cta_text": "Explore Watches",
                                               "cta_link": "/shop?category=watches",
                                               "placement": "hero", "order": 0, "is_active": True})
        Banner.objects.get_or_create(title="Maison Noir Heritage",
                                     defaults={"subtitle": "Italian leather, uncompromising form",
                                               "cta_text": "Shop Bags",
                                               "cta_link": "/shop?category=bags",
                                               "placement": "hero", "order": 1, "is_active": True})
        Banner.objects.get_or_create(title="Veluria — The Art of Time",
                                     defaults={"subtitle": "Swiss movement, diamond detail",
                                               "cta_text": "Discover",
                                               "cta_link": "/collections",
                                               "placement": "mega", "order": 2, "is_active": True})

        # ---- coupons ----
        Coupon.objects.get_or_create(code="LUXE10",
                                     defaults={"description": "10% off your first order",
                                               "discount_type": "percent", "discount_value": 10,
                                               "min_purchase": 500, "is_active": True})
        Coupon.objects.get_or_create(code="WELCOME200",
                                     defaults={"description": "$200 off orders over $2000",
                                               "discount_type": "flat", "discount_value": 200,
                                               "min_purchase": 2000, "is_active": True})
        Coupon.objects.get_or_create(code="VIP15",
                                     defaults={"description": "15% VIP discount",
                                               "discount_type": "percent", "discount_value": 15,
                                               "min_purchase": 1000, "max_discount": 3000,
                                               "is_active": True})

        # ---- blog ----
        bcat, _ = BlogCategory.objects.get_or_create(name="Craftsmanship",
                                                     defaults={"description": "Stories of artisan craft"})
        author = admin
        for title, excerpt in [
            ("The Anatomy of a Tourbillon", "Inside the mechanism that defies gravity."),
            ("18k Gold: A Metallurgy of Desire", "Why purity matters in luxury."),
            ("The Atelier Behind Maison Noir", "A visit to the Florentine workshop."),
        ]:
            bp, created_flag = BlogPost.objects.get_or_create(
                slug=title.lower().replace(" ", "-").replace(":", ""),
                defaults={"title": title, "excerpt": excerpt, "author": author,
                          "category": bcat, "status": "published", "is_featured": True,
                          "reading_time_minutes": 5, "published_at": timezone.now(),
                          "content": f"# {title}\n\n{excerpt}\n\nLuxury is not a price; "
                                     "it is a discipline. In this piece we explore the "
                                     "principles that separate the merely expensive from "
                                     "the genuinely exquisite."})
            if created_flag:
                tag, _ = Tag.objects.get_or_create(name="luxury")
                bp.tags.add(tag)

        # ---- notifications ----
        Notification.objects.get_or_create(
            user=customer, title="Welcome to LUXE",
            defaults={"type": "system", "message": "Your account is ready. Enjoy 10% off with code LUXE10.",
                      "link": "/shop"})

        # ---- a sample review ----
        watch = Product.objects.filter(name__icontains="Tourbillon").first()
        if watch and not Review.objects.filter(product=watch, user=customer).exists():
            Review.objects.create(product=watch, user=customer, rating=5,
                                  title="A masterpiece",
                                  body="The finishing is beyond words. Worth every penny.",
                                  is_verified_purchase=False, is_approved=True)

        self.stdout.write(self.style.SUCCESS(
            "Seed complete. Login: admin@luxe.com / admin12345  or  customer@luxe.com / customer12345"))
