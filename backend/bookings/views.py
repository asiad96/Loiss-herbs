from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Service, Booking
from .serializers import (
    ServiceSerializer,
    BookingSerializer,
    AvailabilitySerializer,
)


class ServiceListView(generics.ListAPIView):
    queryset = Service.objects.filter(is_active=True)
    serializer_class = ServiceSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class AvailabilityView(APIView):
    """GET /api/bookings/availability/?date=2026-06-01&service_id=1"""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        serializer = AvailabilitySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        return Response(
            AvailabilitySerializer().to_representation(serializer.validated_data)
        )


class BookingListCreateView(generics.ListCreateAPIView):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related(
            "service"
        )


class BookingCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk, user=request.user)
        except Booking.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        if booking.status in ("cancelled", "completed"):
            return Response(
                {"error": f"Booking is already {booking.status}."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        old_status = booking.status
        booking.status = "cancelled"
        booking.save(update_fields=["status"])
        try:
            booking.notify_status_change(old_status)
        except Exception:
            pass
        return Response(BookingSerializer(booking).data)
