import stripe
from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, Product, Order
from .serializers import (
    CategorySerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    OrderSerializer,
    CheckoutInputSerializer,
)

stripe.api_key = settings.STRIPE_SECRET_KEY


class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class ProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Product.objects.filter(is_active=True).select_related(
            "category"
        ).prefetch_related("images")
        category_slug = self.request.query_params.get("category")
        if category_slug:
            qs = qs.filter(category__slug=category_slug)
        return qs


class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.filter(is_active=True).prefetch_related("images")
    serializer_class = ProductDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"


class OrderListView(generics.ListAPIView):
    """Logged-in user's past orders."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items__product"
        )


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user)


class CheckoutView(APIView):
    """
    Creates a pending Order and a Stripe Checkout session.
    Returns the session URL so the frontend can redirect the user.
    """

    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = CheckoutInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.create_pending_order(user=request.user)

        # Build Stripe line items from the order's items
        line_items = []
        for item in order.items.all():
            line_items.append(
                {
                    "price_data": {
                        "currency": "usd",
                        "product_data": {"name": item.product.name},
                        "unit_amount": int(item.price_at_purchase * 100),
                    },
                    "quantity": item.quantity,
                }
            )

        frontend = settings.FRONTEND_URL.rstrip("/")

        # If Stripe isn't configured yet, short-circuit and mark the order paid
        # so developers can click through the full flow without Stripe keys.
        if not settings.STRIPE_SECRET_KEY.startswith("sk_"):
            order.status = "paid"
            order.save(update_fields=["status"])
            return Response(
                {
                    "order_id": order.id,
                    "checkout_url": f"{frontend}/order/{order.id}?dev=1",
                    "dev_mode": True,
                }
            )

        try:
            session = stripe.checkout.Session.create(
                mode="payment",
                payment_method_types=["card"],
                line_items=line_items,
                customer_email=order.email,
                success_url=f"{frontend}/order/{order.id}?success=1",
                cancel_url=f"{frontend}/cart?cancelled=1",
                metadata={"order_id": str(order.id)},
            )
        except stripe.error.StripeError as e:
            order.status = "cancelled"
            order.save(update_fields=["status"])
            return Response(
                {"error": str(e)}, status=status.HTTP_400_BAD_REQUEST
            )

        order.stripe_payment_intent_id = session.id
        order.save(update_fields=["stripe_payment_intent_id"])

        return Response({"order_id": order.id, "checkout_url": session.url})


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def stripe_webhook(request):
    """Stripe calls this when a payment succeeds. Marks the order as paid."""
    payload = request.body
    sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except (ValueError, stripe.error.SignatureVerificationError):
        return Response(status=status.HTTP_400_BAD_REQUEST)

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        order_id = session.get("metadata", {}).get("order_id")
        if order_id:
            try:
                order = Order.objects.get(id=order_id)
                order.status = "paid"
                order.save(update_fields=["status"])
                # Decrement stock
                for item in order.items.all():
                    if not item.product.is_made_to_order:
                        Product.objects.filter(id=item.product.id).update(
                            stock_count=item.product.stock_count - item.quantity
                        )
            except Order.DoesNotExist:
                pass
    return Response({"received": True})


class PublicOrderView(generics.RetrieveAPIView):
    """
    Order detail accessible without auth (so guest customers can see their
    order confirmation page). Uses order ID in the URL.
    """

    queryset = Order.objects.prefetch_related("items__product")
    serializer_class = OrderSerializer
    permission_classes = [permissions.AllowAny]
