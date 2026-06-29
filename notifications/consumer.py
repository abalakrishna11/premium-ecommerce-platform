"""notifications — async WebSocket consumer for realtime notifications.

Clients connect to /ws/notifications/?token=<JWT> and receive JSON notifications.
"""
from urllib.parse import parse_qs

from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError


@database_sync_to_async
def _get_user_from_token(token: str):
    try:
        access = AccessToken(token)
        from accounts.models import User
        return User.objects.filter(id=access["user_id"]).first()
    except (InvalidToken, TokenError, ValueError, KeyError, TypeError):
        return None


class NotificationConsumer(AsyncJsonWebsocketConsumer):
    """Broadcasts notifications to authenticated users over a private group."""

    async def connect(self):
        query = parse_qs(self.scope.get("query_string", b"").decode())
        token = query.get("token", [None])[0]
        user = await _get_user_from_token(token) if token else None

        if user is None:
            await self.close(code=4401)
            return

        self.user = user
        self.group_name = f"user_{user.id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send_json({"type": "connected", "message": f"Welcome {user.display_name}"})

    async def disconnect(self, code):
        group = getattr(self, "group_name", None)
        if group:
            await self.channel_layer.group_discard(group, self.channel_name)

    async def notification_message(self, event):
        """Handler for 'notification_message' events broadcast to the group."""
        await self.send_json(event["data"])
