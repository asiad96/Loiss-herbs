from django.db import transaction
from rest_framework import serializers

from .models import (
    Category,
    Product,
    ProductImage,
    Order,
    OrderItem,
)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt_text", "is_primary"]


class ProductListSerializer(serializers.ModelSerializer):
    """Compact serializer for product listings."""

    category = serializers.SlugRelatedField(read_only=True, slug_field="slug")
    primary_image = serializers.SerializerMethodField()
    is_in_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "category",
            "price",
            "is_made_to_order",
            "is_in_stock",
            "primary_image",
        ]

    def get_primary_image(self, obj):
        image = obj.images.filter(is_primary=True).first() or obj.images.first()
        if image:
            request = self.context.get("request")
            url = image.image.url
            return request.build_absolute_uri(url) if request else url
        return None


class ProductDetailSerializer(serializers.ModelSerializer):
    """Full serializer with all images and nested category info."""

    category = CategorySerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    is_in_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "category",
            "description",
            "price",
            "stock_count",
            "is_made_to_order",
            "is_in_stock",
            "images",
        ]


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    subtotal = serializers.DecimalField(
        max_digits=10, decimal_places=2, read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "quantity",
            "price_at_purchase",
            "subtotal",
        ]
        read_only_fields = ["price_at_purchase"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "full_name",
            "email",
            "shipping_address",
            "shipping_city",
            "shipping_postcode",
            "shipping_country",
            "status",
            "total",
            "notes",
            "items",
            "created_at",
        ]
        read_only_fields = ["status", "total", "created_at"]


class CheckoutItemInputSerializer(serializers.Serializer):
    """One line item passed from the frontend cart at checkout."""

    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class CheckoutInputSerializer(serializers.Serializer):
    """Payload posted by the frontend to start a Stripe checkout session."""

    full_name = serializers.CharField(max_length=200)
    email = serializers.EmailField()
    shipping_address = serializers.CharField(max_length=255)
    shipping_city = serializers.CharField(max_length=100)
    shipping_postcode = serializers.CharField(max_length=20)
    shipping_country = serializers.CharField(max_length=100)
    notes = serializers.CharField(required=False, allow_blank=True)
    items = CheckoutItemInputSerializer(many=True, min_length=1)

    def validate_items(self, items):
        ids = [i["product_id"] for i in items]
        products = {
            p.id: p for p in Product.objects.filter(id__in=ids, is_active=True)
        }
        if len(products) != len(set(ids)):
            raise serializers.ValidationError("One or more products are unavailable.")
        for item in items:
            product = products[item["product_id"]]
            if not product.is_made_to_order and product.stock_count < item["quantity"]:
                raise serializers.ValidationError(
                    f"Not enough stock for '{product.name}'."
                )
        return items

    @transaction.atomic
    def create_pending_order(self, user=None):
        """Create an Order + OrderItems; return the order (status='pending')."""
        data = self.validated_data
        items = data["items"]
        products = Product.objects.select_for_update().filter(
            id__in=[i["product_id"] for i in items]
        )
        products_by_id = {p.id: p for p in products}

        order = Order.objects.create(
            user=user if user and user.is_authenticated else None,
            full_name=data["full_name"],
            email=data["email"],
            shipping_address=data["shipping_address"],
            shipping_city=data["shipping_city"],
            shipping_postcode=data["shipping_postcode"],
            shipping_country=data["shipping_country"],
            notes=data.get("notes", ""),
            total=0,
        )
        for item in items:
            product = products_by_id[item["product_id"]]
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=item["quantity"],
                price_at_purchase=product.price,
            )
        order.recalculate_total()
        return order
