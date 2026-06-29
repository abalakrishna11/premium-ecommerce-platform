"""dashboard — admin/customer dashboard summary endpoints."""
from django.db.models import Sum, Count
from django.urls import path
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsStaffOrAdmin
from orders.models import Order
from products.models import Product
from reviews.models import Review
from notifications.models import Notification


class AdminDashboardView(APIView):
    permission_classes = [IsStaffOrAdmin]

    def get(self, request):
        paid = Order.objects.filter(is_paid=True)
        return Response({
            "kpis": {
                "revenue": float(paid.aggregate(t=Sum("total"))["t"] or 0),
                "orders": Order.objects.count(),
                "pending_orders": Order.objects.filter(status="pending").count(),
                "products": Product.objects.filter(is_deleted=False).count(),
                "reviews": Review.objects.count(),
                "low_stock": Product.objects.filter(stock__lte=5).count(),
            },
            "recent_orders": [
                {"id": str(o.id), "order_number": o.order_number,
                 "customer": o.user.email if o.user else "Guest",
                 "total": float(o.total), "status": o.status,
                 "created_at": o.created_at.isoformat()}
                for o in Order.objects.select_related("user").order_by("-created_at")[:8]
            ],
        })


class CustomerDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        u = request.user
        orders = Order.objects.filter(user=u)
        return Response({
            "kpis": {
                "orders": orders.count(),
                "spent": float(orders.aggregate(t=Sum("total"))["t"] or 0),
                "pending": orders.filter(status__in=["pending", "confirmed", "processing", "shipped"]).count(),
                "unread_notifications": Notification.objects.filter(user=u, is_read=False).count(),
            },
            "recent_orders": [
                {"id": str(o.id), "order_number": o.order_number, "total": float(o.total),
                 "status": o.status, "created_at": o.created_at.isoformat()}
                for o in orders.order_by("-created_at")[:5]
            ],
        })


urlpatterns = [
    path("dashboard/admin/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("dashboard/", CustomerDashboardView.as_view(), name="customer-dashboard"),
]
