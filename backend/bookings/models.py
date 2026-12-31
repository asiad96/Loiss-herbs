from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.utils import timezone
from datetime import datetime, timedelta
from django.core.mail import send_mail
from django.conf import settings
from django.template.loader import render_to_string


class BusinessHours(models.Model):
    """
    Stores the herbalist's available hours for each day of the week.
    """

    DAYS_OF_WEEK = [
        (0, "Monday"),
        (1, "Tuesday"),
        (2, "Wednesday"),
        (3, "Thursday"),
        (4, "Friday"),
        (5, "Saturday"),
        (6, "Sunday"),
    ]

    day = models.IntegerField(choices=DAYS_OF_WEEK)
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_available = models.BooleanField(default=True)

    class Meta:
        ordering = ["day"]
        verbose_name = "Business Hours"
        verbose_name_plural = "Business Hours"

    def __str__(self):
        return f"{self.get_day_display()}: {self.start_time} - {self.end_time}"

    @classmethod
    def is_time_available(cls, date, time):
        """Check if a given time is within business hours for that day."""
        try:
            hours = cls.objects.get(day=date.weekday(), is_available=True)
            return hours.start_time <= time <= hours.end_time
        except cls.DoesNotExist:
            return False


class Service(models.Model):
    """A consultation service offered by the herbalist."""

    name = models.CharField(max_length=200)
    description = models.TextField()
    duration = models.IntegerField(help_text="Duration in minutes")
    price = models.DecimalField(max_digits=6, decimal_places=2)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Booking(models.Model):
    """
    A consultation booking. Two creation flows:
    1. Customer books through the site (starts as 'pending')
    2. Herbalist creates booking via admin (can be set to any status directly)
    """

    BOOKING_STATUS = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
        ("completed", "Completed"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    service = models.ForeignKey(Service, on_delete=models.CASCADE)
    date = models.DateField()
    time = models.TimeField()
    status = models.CharField(
        max_length=20,
        choices=BOOKING_STATUS,
        default="pending",
    )
    video_call_link = models.URLField(
        blank=True,
        help_text="Zoom/Meet link — added by the herbalist when confirming",
    )
    created_by_admin = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-time"]

    def clean(self):
        """
        Validate booking:
        1. Not in the past
        2. Within business hours (start and end)
        3. Doesn't overlap with another booking
        """
        if not self.date or not self.time:
            return

        booking_datetime = datetime.combine(self.date, self.time)
        if timezone.is_naive(booking_datetime):
            booking_datetime = timezone.make_aware(booking_datetime)
        if booking_datetime < timezone.now():
            raise ValidationError("Cannot book appointments in the past")

        if not BusinessHours.is_time_available(self.date, self.time):
            raise ValidationError("This time is outside of available business hours")

        duration = timedelta(minutes=self.service.duration)
        booking_end = (datetime.combine(self.date, self.time) + duration).time()

        if not BusinessHours.is_time_available(self.date, booking_end):
            raise ValidationError("The appointment would end outside business hours")

        overlapping = Booking.objects.filter(
            date=self.date, status__in=["pending", "confirmed"]
        ).exclude(id=self.id)

        for booking in overlapping:
            other_start = booking.time
            other_end = (
                datetime.combine(booking.date, booking.time)
                + timedelta(minutes=booking.service.duration)
            ).time()

            if (
                (self.time <= other_start < booking_end)
                or (self.time < other_end <= booking_end)
                or (other_start <= self.time < other_end)
            ):
                raise ValidationError("This time slot overlaps with another booking")

    def save(self, *args, **kwargs):
        if not self.pk and not self.created_by_admin:
            self.status = "pending"
        self.clean()
        super().save(*args, **kwargs)

    def notify_new_booking(self):
        subject = "New Booking Request"
        message = render_to_string(
            "bookings/email/new_booking.txt",
            {
                "booking": self,
                "admin_url": f"/admin/bookings/booking/{self.pk}/change/",
            },
        )
        self._send_email_to_herbalist(subject, message)
        self._send_email_to_client(
            "Booking Request Received",
            "Thank you for your booking request. We will confirm your appointment soon.",
        )

    def notify_status_change(self, old_status):
        subject = f"Booking {self.status.title()}"
        message = (
            f"Your booking for {self.service.name} on {self.date} "
            f"at {self.time} has been {self.status}."
        )
        if self.status == "confirmed" and self.video_call_link:
            message += f"\n\nVideo call link: {self.video_call_link}"
        self._send_email_to_client(subject, message)

    def _send_email_to_herbalist(self, subject, message):
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [settings.HERBALIST_EMAIL],
            fail_silently=True,
        )

    def _send_email_to_client(self, subject, message):
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [self.user.email],
            fail_silently=True,
        )

    def __str__(self):
        return f"{self.user.get_full_name() or self.user.username} - {self.service} on {self.date} at {self.time}"
