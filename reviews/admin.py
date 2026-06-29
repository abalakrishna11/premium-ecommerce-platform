from django.contrib import admin
from .models import Review, ReviewImage, ReviewReply


class ReviewImageInline(admin.TabularInline):
    model = ReviewImage
    extra = 1


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("product", "user", "rating", "is_verified_purchase", "is_approved", "helpful_votes", "created_at")
    list_filter = ("rating", "is_verified_purchase", "is_approved")
    search_fields = ("product__name", "user__email", "body")
    inlines = [ReviewImageInline]


admin.site.register(ReviewReply)
