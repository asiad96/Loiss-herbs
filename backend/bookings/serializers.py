from datetime import datetime, timedelta, time as dtime

from django.core.exceptions import ValidationError
from rest_framework import serializers

from .models import BusinessHours, Service, Booking


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ["id", "name", "description", "duration", "price"]


class BookingSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source="service.name", read_only=True)
    service_duration = serializers.IntegerField(
        source="service.duration", read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "service",
            "service_name",
            "service_duration",
            "date",
            "time",
            "status",
            "video_call_link",
            "notes",
            "created_at",
        ]
        read_only_fields = ["status", "video_call_link", "created_at"]

    def validate(self, attrs):
        # Run the model's clean() so we get the same validation the admin uses.
        booking = Booking(
            user=self.context["request"].user,
            service=attrs["service"],
            date=attrs["date"],
            time=attrs["time"],
        )
        try:
            booking.clean()
        except ValidationError as exc:
            raise serializers.ValidationError(exc.message_dict or exc.messages)
        return attrs

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        booking = super().create(validated_data)
        try:
            booking.notify_new_booking()
        except Exception:
            pass
        return booking


class AvailabilitySerializer(serializers.Serializer):
    """Returns a list of available start-times for a given date + service."""

    date = serializers.DateField()
    service_id = serializers.IntegerField()

    def to_representation(self, instance):
        date = instance["date"]
        service_id = instance["service_id"]

        try:
            service = Service.objects.get(id=service_id, is_active=True)
        except Service.DoesNotExist:
            return {"date": date, "slots": []}

        try:
            hours = BusinessHours.objects.get(
                day=date.weekday(), is_available=True
            )
        except BusinessHours.DoesNotExist:
            return {"date": date, "slots": []}

        # Build 30-minute slots within business hours
        slot_length = timedelta(minutes=30)
        duration = timedelta(minutes=service.duration)
        start = datetime.combine(date, hours.start_time)
        end_boundary = datetime.combine(date, hours.end_time)

        # Existing bookings for the day
        booked = Booking.objects.filter(
            date=date, status__in=["pending", "confirmed"]
        ).select_related("service")

        def overlaps(slot_start):
            slot_end = slot_start + duration
            if slot_end.time() > hours.end_time:
                return True
            for b in booked:
                b_start = datetime.combine(b.date, b.time)
                b_end = b_start + timedelta(minutes=b.service.duration)
                if slot_start < b_end and b_start < slot_end:
                    return True
            return False

        slots = []
        cursor = start
        while cursor + duration <= end_boundary:
            if not overlaps(cursor):
                slots.append(cursor.time().strftime("%H:%M"))
            cursor += slot_length

        return {"date": date.isoformat(), "slots": slots}
