from django.urls import path
from . import views

app_name = "store"

urlpatterns = [
    path("categories/", views.CategoryListView.as_view(), name="category-list"),
    path("products/", views.ProductListView.as_view(), name="product-list"),
    path("products/<slug:slug>/", views.ProductDetailView.as_view(), name="product-detail"),
    path("orders/", views.OrderListView.as_view(), name="order-list"),
    path("orders/<int:pk>/", views.OrderDetailView.as_view(), name="order-detail"),
    path("orders/public/<int:pk>/", views.PublicOrderView.as_view(), name="public-order"),
    path("checkout/", views.CheckoutView.as_view(), name="checkout"),
    path("stripe/webhook/", views.stripe_webhook, name="stripe-webhook"),
]
