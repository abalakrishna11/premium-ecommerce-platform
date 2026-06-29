"""reviews — serializer + viewset + create + helpful/reply actions."""
from django.urls import include, path
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response

from accounts.serializers import UserPublicSerializer
from products.models import Product
from orders.models import Order
from .models import Review, ReviewImage, ReviewReply


class ReviewImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = ReviewImage
        fields = ["id", "image"]

    def get_image(self, obj):
        request = self.context.get("request")
        if obj.image:
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return None


class ReviewReplySerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)

    class Meta:
        model = ReviewReply
        fields = ["id", "user", "body", "created_at"]


class ReviewSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    images = ReviewImageSerializer(many=True, read_only=True)
    replies = ReviewReplySerializer(many=True, read_only=True)

    class Meta:
        model = Review
        fields = ["id", "product", "user", "rating", "title", "body",
                  "is_verified_purchase", "is_approved", "helpful_votes",
                  "images", "replies", "created_at"]
        read_only_fields = ["user", "is_verified_purchase", "is_approved",
                            "helpful_votes", "reported_count"]


class CreateReviewSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    rating = serializers.IntegerField(min_value=1, max_value=5)
    title = serializers.CharField(max_length=200, required=False, allow_blank=True)
    body = serializers.CharField()


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.filter(is_approved=True)
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    filterset_fields = ["product", "rating", "is_verified_purchase"]
    ordering_fields = ["created_at", "rating", "helpful_votes"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        # mark verified purchase if user bought the product
        product_id = self.request.data.get("product_id")
        verified = Order.objects.filter(
            user=self.request.user, items__product_id=product_id).exists()
        serializer.save(user=self.request.user, is_verified_purchase=verified)

    def create(self, request, *args, **kwargs):
        ser = CreateReviewSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        product = Product.objects.filter(id=ser.validated_data["product_id"]).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        review = Review.objects.create(
            product=product, user=request.user,
            rating=ser.validated_data["rating"],
            title=ser.validated_data.get("title", ""),
            body=ser.validated_data["body"],
            is_verified_purchase=Order.objects.filter(
                user=request.user, items__product=product).exists(),
        )
        # update product aggregate rating
        reviews = Review.objects.filter(product=product, is_approved=True)
        product.review_count = reviews.count()
        product.rating = round(sum(r.rating for r in reviews) / max(product.review_count, 1), 2)
        product.save()
        return Response(ReviewSerializer(review, context={"request": request}).data,
                        status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def helpful(self, request, pk=None):
        review = self.get_object()
        review.helpful_votes += 1
        review.save()
        return Response({"helpful_votes": review.helpful_votes})

    @action(detail=True, methods=["post"])
    def reply(self, request, pk=None):
        review = self.get_object()
        body = request.data.get("body", "").strip()
        if not body:
            return Response({"detail": "Reply body required."}, status=status.HTTP_400_BAD_REQUEST)
        reply = ReviewReply.objects.create(review=review, user=request.user, body=body)
        return Response(ReviewReplySerializer(reply).data, status=status.HTTP_201_CREATED)


router = DefaultRouter()
router.register("reviews", ReviewViewSet, basename="review")

urlpatterns = [
    path("", include(router.urls)),
    path("reviews/create/", ReviewViewSet.as_view({"post": "create"}), name="review-create"),
]
