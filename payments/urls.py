"""payments — serializer + viewset + verify + refund. Multi-gateway simulation."""
import uuid
from django.urls import path
from rest_framework import serializers, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ViewSet

from orders.models import Order
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ["id", "payment_number", "order", "gateway", "amount", "currency",
                  "status", "gateway_order_id", "gateway_payment_id",
                  "refund_amount", "created_at"]


class InitiatePaymentSerializer(serializers.Serializer):
    order_id = serializers.UUIDField()
    gateway = serializers.ChoiceField(choices=Payment.Gateway.choices)


class VerifyPaymentSerializer(serializers.Serializer):
    payment_id = serializers.UUIDField()
    gateway_payment_id = serializers.CharField()
    gateway_signature = serializers.CharField(required=False, allow_blank=True)


class PaymentService:
    @staticmethod
    def initiate(user, order_id, gateway):
        try:
            order = Order.objects.get(id=order_id, user=user)
        except Order.DoesNotExist:
            raise ValueError("Order not found.")
        payment = Payment.objects.create(
            order=order, gateway=gateway, amount=order.total,
            gateway_order_id=f"GO-{uuid.uuid4().hex[:16].upper()}",
            status=Payment.Status.INITIATED,
        )
        return payment

    @staticmethod
    def verify(payment_id, gateway_payment_id, gateway_signature=""):
        try:
            payment = Payment.objects.get(id=payment_id)
        except Payment.DoesNotExist:
            raise ValueError("Payment not found.")
        # Demo verification: accept any non-empty gateway_payment_id.
        # In prod, verify the signature with the gateway SDK (Razorpay/PayPal).
        payment.gateway_payment_id = gateway_payment_id
        payment.gateway_signature = gateway_signature
        payment.status = Payment.Status.SUCCESS
        payment.save()
        order = payment.order
        order.is_paid = True
        order.paid_at = payment.updated_at
        order.status = Order.Status.CONFIRMED
        order.save()
        return payment

    @staticmethod
    def refund(payment_id, amount=None):
        try:
            payment = Payment.objects.get(id=payment_id)
        except Payment.DoesNotExist:
            raise ValueError("Payment not found.")
        amount = amount or payment.amount
        payment.refund_amount = amount
        payment.refund_id = f"RFND-{uuid.uuid4().hex[:12].upper()}"
        payment.status = (Payment.Status.REFUNDED if amount >= payment.amount
                          else Payment.Status.PARTIALLY_REFUNDED)
        payment.save()
        return payment


class PaymentInitiateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = InitiatePaymentSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            payment = PaymentService.initiate(
                request.user, ser.validated_data["order_id"], ser.validated_data["gateway"])
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


class PaymentVerifyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = VerifyPaymentSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            payment = PaymentService.verify(
                ser.validated_data["payment_id"],
                ser.validated_data["gateway_payment_id"],
                ser.validated_data.get("gateway_signature", ""),
            )
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(PaymentSerializer(payment).data)


class PaymentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Payment.objects.all()
        if request.user.role not in ("admin", "super_admin", "staff"):
            qs = qs.filter(order__user=request.user)
        return Response(PaymentSerializer(qs, many=True).data)


class PaymentRefundView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        pid = request.data.get("payment_id")
        amount = request.data.get("amount")
        try:
            payment = PaymentService.refund(pid, float(amount) if amount else None)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(PaymentSerializer(payment).data)


urlpatterns = [
    path("payments/", PaymentListView.as_view(), name="payment-list"),
    path("payments/initiate/", PaymentInitiateView.as_view(), name="payment-initiate"),
    path("payments/verify/", PaymentVerifyView.as_view(), name="payment-verify"),
    path("payments/refund/", PaymentRefundView.as_view(), name="payment-refund"),
]
