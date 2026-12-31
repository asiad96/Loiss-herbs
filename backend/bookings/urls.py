from django.urls import path
from . import views

app_name = "bookings"

urlpatterns = [
    path("services/", views.ServiceListView.as_view(), name="service-list"),
    path("availability/", views.AvailabilityView.as_view(), name="availability"),
    path("", views.BookingListCreateView.as_view(), name="booking-list-create"),
    path("<int:pk>/cancel/", views.BookingCancelView.as_view(), name="booking-cancel"),
]
