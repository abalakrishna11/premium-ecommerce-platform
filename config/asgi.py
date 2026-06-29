"""ASGI config — Django + Channels (HTTP + WebSocket)."""
import os

from channels.routing import ProtocolTypeRouter, URLRouter
from channels.generic.websocket import AsyncWebsocketConsumer
from django.core.asgi import get_asgi_application
from django.urls import path

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

django_asgi_app = get_asgi_application()


class CatchAllWebSocket(AsyncWebsocketConsumer):
    """Accepts then closes any unmapped websocket path, so unknown
    ws requests (e.g. leftover dev HMR clients) never crash the server."""

    async def connect(self):
        await self.accept()
        await self.close()


from notifications.routing import websocket_urlpatterns  # noqa: E402

# Append a catch-all so no ws path raises "No route found".
websocket_urlpatterns = list(websocket_urlpatterns) + [
    path(r"<path:route>", CatchAllWebSocket.as_asgi()),
]


application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": URLRouter(websocket_urlpatterns),
})
