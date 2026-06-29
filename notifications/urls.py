"""notifications — serializer + viewset + mark-read + broadcast helper."""
from django.urls import include, path
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "type", "title", "message", "link", "is_read",
                  "metadata", "created_at"]


def notify_user(user, title, message, ntype="system", link="", metadata=None):
    """Create a notification and push it over the user's WebSocket group."""
    n = Notification.objects.create(
        user=user, type=ntype, title=title, message=message, link=link,
        metadata=metadata or {},
    )
    try:
        layer = get_channel_layer()
        async_to_sync(layer.group_send)(
            f"user_{user.id}",
            {"type": "notification.message",
             "data": NotificationSerializer(n).data},
        )
    except Exception:
        pass
    return n


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "post"]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    @action(detail=False, methods=["post"], url_path="mark-all-read")
    def mark_all_read(self, request):
        self.get_queryset().update(is_read=True)
        return Response({"detail": "All marked read."})

    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        return Response({"count": self.get_queryset().filter(is_read=False).count()})


router = DefaultRouter()
router.register("notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("", include(router.urls)),
    path("notifications/mark-all-read/",
         NotificationViewSet.as_view({"post": "mark_all_read"}), name="notif-mark-all"),
    path("notifications/unread-count/",
         NotificationViewSet.as_view({"get": "unread_count"}), name="notif-unread"),
]
