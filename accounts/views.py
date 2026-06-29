"""accounts — DRF views: register, login (JWT), profile, password, OTP, addresses."""
from django.utils import timezone
from rest_framework import viewsets, status, mixins
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User, Address, AuditLog
from .serializers import (
    UserSerializer, AddressSerializer, RegisterSerializer, LoginSerializer,
    ChangePasswordSerializer, ForgotPasswordSerializer, ResetPasswordSerializer,
    OTPVerifySerializer, AuditLogSerializer,
)
from .permissions import IsOwnerOrReadOnly
from .services import (
    generate_otp, verify_otp, make_password_reset_token,
    consume_password_reset_token, log_audit,
)


def _jwt_for(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        otp = generate_otp(user)
        log_audit(user, "register", user.email, request.META.get("REMOTE_ADDR"))
        tokens = _jwt_for(user)
        return Response({
            "user": UserSerializer(user).data,
            **tokens,
            "otp": otp,  # demo: returned for convenience; in prod email this instead
            "message": "Account created. Verify your email with the OTP.",
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = LoginSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        user = ser.validated_data["user"]
        tokens = _jwt_for(user)
        log_audit(user, "login", user.email, request.META.get("REMOTE_ADDR"))
        return Response({
            "user": UserSerializer(user).data,
            **tokens,
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh = request.data.get("refresh")
        if refresh:
            from rest_framework_simplejwt.tokens import RefreshToken
            try:
                RefreshToken(refresh).blacklist()
            except Exception:
                pass
        log_audit(request.user, "logout", request.user.email)
        return Response({"detail": "Logged out."})


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        user = request.user
        ser = UserSerializer(user, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = ChangePasswordSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        request.user.set_password(ser.validated_data["new_password"])
        request.user.save()
        log_audit(request.user, "change_password", request.user.email)
        return Response({"detail": "Password updated."})


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = ForgotPasswordSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = User.objects.filter(email=ser.validated_data["email"]).first()
        if user:
            token = make_password_reset_token(user)
            return Response({"detail": "Reset token generated.",
                             "reset_token": token})  # demo: returned; in prod email it
        return Response({"detail": "If that email exists, a reset link was sent."})


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = ResetPasswordSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = consume_password_reset_token(ser.validated_data["token"])
        if not user:
            return Response({"detail": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(ser.validated_data["new_password"])
        user.save()
        return Response({"detail": "Password reset successful."})


class OTPVerifyView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = OTPVerifySerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ok = verify_otp(ser.validated_data["email"], ser.validated_data["otp"])
        if not ok:
            return Response({"detail": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Email verified."})


class ResendOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        user = User.objects.filter(email=email).first()
        if not user:
            return Response({"detail": "If that email exists, an OTP was sent."})
        otp = generate_otp(user)
        return Response({"detail": "OTP sent.", "otp": otp})


class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save()

    @action(detail=True, methods=["post"])
    def set_default(self, request, pk=None):
        Address.objects.filter(user=request.user).update(is_default=False)
        addr = self.get_object()
        addr.is_default = True
        addr.save()
        return Response(AddressSerializer(addr).data)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = AuditLog.objects.all()
        if self.request.user.role not in ("admin", "super_admin", "staff"):
            qs = qs.filter(user=self.request.user)
        return qs
