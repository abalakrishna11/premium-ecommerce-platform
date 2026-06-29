"""analytics — revenue/sales/users/inventory aggregation endpoints."""
from collections import OrderedDict
from datetime import timedelta

from django.db.models import Sum, Count, Avg
from django.urls import path
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsStaffOrAdmin
from orders.models import Order, OrderItem
from products.models import Product
from accounts.models import User
from payments.models import Payment


def _daily_series(qs, date_field, value_field, days=30):
    end = timezone.now()
    start = end - timedelta(days=days - 1)
    buckets = { (start + timedelta(days=i)).date(): 0 for i in range(days) }
    rows = (qs.filter(**{f"{date_field}__gte": start})
            .extra({"day": f"date({date_field})"}).values("day")
            .annotate(total=Sum(value_field)) if value_field else
            qs.filter(**{f"{date_field}__gte": start})
            .extra({"day": f"date({date_field})"}).values("day")
            .annotate(total=Count("id")))
    for row in rows:
        day = row["day"]
        if isinstance(day, str):
            from datetime import datetime
            day = datetime.fromisoformat(day).date()
        if day in buckets:
            buckets[day] = float(row["total"] or 0)
    return [{"date": d.isoformat(), "value": v} for d, v in buckets.items()]


class AnalyticsOverviewView(APIView):
    permission_classes = [IsStaffOrAdmin]

    def get(self, request):
        now = timezone.now()
        month_ago = now - timedelta(days=30)
        paid_orders = Order.objects.filter(is_paid=True)
        revenue = paid_orders.aggregate(t=Sum("total"))["t"] or 0
        orders_count = Order.objects.count()
        customers = User.objects.filter(role="customer").count()
        products_count = Product.objects.filter(is_deleted=False).count()
        low_stock = Product.objects.filter(stock__lte=5, is_deleted=False).count()
        aov = float(revenue) / max(orders_count, 1)

        return Response(OrderedDict([
            ("revenue", {"total": float(revenue), "currency": "USD"}),
            ("orders", {"total": orders_count,
                        "last_30d": Order.objects.filter(created_at__gte=month_ago).count()}),
            ("customers", {"total": customers,
                           "last_30d": User.objects.filter(date_joined__gte=month_ago).count()}),
            ("products", {"total": products_count, "low_stock": low_stock}),
            ("average_order_value", round(aov, 2)),
            ("conversion_rate", round(customers / max(orders_count, 1) * 100, 2)),
        ]))


class RevenueChartView(APIView):
    permission_classes = [IsStaffOrAdmin]

    def get(self, request):
        days = int(request.query_params.get("days", 30))
        series = _daily_series(Order.objects.filter(is_paid=True), "created_at", "total", days)
        return Response({"labels": [p["date"] for p in series],
                         "values": [p["value"] for p in series]})


class SalesChartView(APIView):
    permission_classes = [IsStaffOrAdmin]

    def get(self, request):
        days = int(request.query_params.get("days", 30))
        series = _daily_series(Order.objects.all(), "created_at", None, days)
        return Response({"labels": [p["date"] for p in series],
                         "values": [p["value"] for p in series]})


class UserGrowthChartView(APIView):
    permission_classes = [IsStaffOrAdmin]

    def get(self, request):
        days = int(request.query_params.get("days", 30))
        series = _daily_series(User.objects.all(), "date_joined", None, days)
        # cumulative
        cumulative, running = [], 0
        for p in series:
            running += p["value"]
            cumulative.append(running)
        return Response({"labels": [p["date"] for p in series], "values": cumulative})


class InventoryChartView(APIView):
    permission_classes = [IsStaffOrAdmin]

    def get(self, request):
        cats = (Product.objects.filter(is_deleted=False)
                .values("category__name").annotate(stock=Sum("stock"), items=Count("id")))
        return Response([{"category": c["category__name"] or "Uncategorized",
                          "stock": c["stock"], "items": c["items"]} for c in cats])


class TopProductsView(APIView):
    permission_classes = [IsStaffOrAdmin]

    def get(self, request):
        top = (OrderItem.objects.values("product_name", "product_sku")
               .annotate(qty=Sum("quantity"), revenue=Sum("line_total"))
               .order_by("-qty")[:10])
        return Response([{"name": t["product_name"], "sku": t["product_sku"],
                          "qty": t["qty"], "revenue": float(t["revenue"])} for t in top])


urlpatterns = [
    path("analytics/", AnalyticsOverviewView.as_view(), name="analytics-overview"),
    path("analytics/revenue/", RevenueChartView.as_view(), name="analytics-revenue"),
    path("analytics/sales/", SalesChartView.as_view(), name="analytics-sales"),
    path("analytics/users/", UserGrowthChartView.as_view(), name="analytics-users"),
    path("analytics/inventory/", InventoryChartView.as_view(), name="analytics-inventory"),
    path("analytics/top-products/", TopProductsView.as_view(), name="analytics-top"),
]
