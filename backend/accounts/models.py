from django.db import models
from django.contrib.auth.models import User


class UserProfile(models.Model):
    """
    Extends Django's built-in User with extra fields.
    Created automatically via signal when a User is created.

    Fields like first_name, last_name, and email already live on User —
    no need to duplicate them here. Medical fields are optional and only
    used by clients who book consultations.
    """

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile",
        help_text="Linked user account",
    )
    phone = models.CharField(
        max_length=20,
        blank=True,
        help_text="Contact phone number",
    )

    # Consultation-only fields. Blank for shop-only customers.
    medical_conditions = models.TextField(
        blank=True,
        help_text="Relevant medical conditions (consultations only)",
    )
    allergies = models.TextField(
        blank=True,
        help_text="Allergies to herbs or other substances (consultations only)",
    )
    current_medications = models.TextField(
        blank=True,
        help_text="Current medications or supplements (consultations only)",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.get_full_name() or self.user.username
