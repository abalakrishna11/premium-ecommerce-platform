"""blogs — serializers + viewset + comments + urls."""
from django.urls import include, path
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response

from accounts.serializers import UserPublicSerializer
from accounts.pagination import StandardPagination
from .models import BlogCategory, Tag, BlogPost, BlogComment


class BlogCategorySerializer(serializers.ModelSerializer):
    post_count = serializers.SerializerMethodField()

    class Meta:
        model = BlogCategory
        fields = ["id", "name", "slug", "description", "post_count", "created_at"]

    def get_post_count(self, obj):
        return obj.posts.filter(status="published").count()


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "slug"]


class BlogCommentSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = BlogComment
        fields = ["id", "post", "user", "name", "body", "is_approved",
                  "parent", "replies", "created_at"]

    def get_replies(self, obj):
        if obj.parent is None:
            return BlogCommentSerializer(obj.replies.all(), many=True).data
        return []


class BlogPostSerializer(serializers.ModelSerializer):
    author = UserPublicSerializer(read_only=True)
    category = BlogCategorySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = BlogPost
        fields = ["id", "title", "slug", "excerpt", "content", "cover_image",
                  "author", "category", "tags", "status", "is_featured", "views",
                  "reading_time_minutes", "published_at", "meta_title",
                  "meta_description", "created_at"]

    def get_cover_image(self, obj):
        request = self.context.get("request")
        if obj.cover_image:
            url = obj.cover_image.url
            return request.build_absolute_uri(url) if request else url
        return None


class BlogPostListSerializer(serializers.ModelSerializer):
    category = serializers.StringRelatedField()
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = BlogPost
        fields = ["id", "title", "slug", "excerpt", "cover_image", "category",
                  "is_featured", "views", "reading_time_minutes", "published_at"]

    def get_cover_image(self, obj):
        request = self.context.get("request")
        if obj.cover_image:
            url = obj.cover_image.url
            return request.build_absolute_uri(url) if request else url
        return None


class BlogCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = BlogCategory.objects.all()
    serializer_class = BlogCategorySerializer
    lookup_field = "slug"


class BlogPostViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = BlogPost.objects.filter(status="published").select_related("author", "category")
    serializer_class = BlogPostSerializer
    pagination_class = StandardPagination
    lookup_field = "slug"
    filterset_fields = ["category", "is_featured", "tags"]
    search_fields = ["title", "excerpt", "content"]
    ordering_fields = ["published_at", "views", "created_at"]
    ordering = ["-published_at"]

    def get_serializer_class(self):
        if self.action == "list":
            return BlogPostListSerializer
        return BlogPostSerializer

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.views += 1
        instance.save(update_fields=["views"])
        return super().retrieve(request, *args, **kwargs)

    @action(detail=True, methods=["get", "post"])
    def comments(self, request, slug=None):
        post = self.get_object()
        if request.method == "POST":
            if not request.user.is_authenticated:
                return Response({"detail": "Authentication required."}, status=status.HTTP_401_UNAUTHORIZED)
            body = request.data.get("body", "").strip()
            if not body:
                return Response({"detail": "Comment body required."}, status=status.HTTP_400_BAD_REQUEST)
            comment = BlogComment.objects.create(
                post=post, user=request.user, body=body,
                parent_id=request.data.get("parent_id") or None,
            )
            return Response(BlogCommentSerializer(comment).data, status=status.HTTP_201_CREATED)
        comments = post.comments.filter(parent__isnull=True, is_approved=True)
        return Response(BlogCommentSerializer(comments, many=True).data)


router = DefaultRouter()
router.register("blog/categories", BlogCategoryViewSet, basename="blog-category")
router.register("blog/posts", BlogPostViewSet, basename="blog-post")

urlpatterns = [
    path("", include(router.urls)),
]
