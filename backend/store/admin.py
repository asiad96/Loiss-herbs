from django.contrib import admin
from .models import (
    Category,
    Product,
    ProductImage,
    Cart,
    CartItem,
    Order,
    OrderItem,
)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


class ProductImageInline(admin.TabularInline):
    """Edit a product's images directly on the product page."""

    model = ProductImage
    extra = 1
    fields = ("image", "alt_text", "is_primary")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "category",
        "price",
        "stock_count",
        "is_made_to_order",
        "is_active",
    )
    list_filter = ("category", "is_active", "is_made_to_order")
    list_editable = ("price", "stock_count", "is_active")
    search_fields = ("name", "description")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductImageInline]
    fieldsets = (
        (None, {"fields": ("name", "slug", "category", "description")}),
        ("Pricing & Stock", {"fields": ("price", "stock_count", "is_made_to_order")}),
        ("Visibility", {"fields": ("is_active",)}),
    )


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0
    readonly_fields = ("added_at",)


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ("__str__", "item_count", "total", "updated_at")
    inlines = [CartItemInline]
    readonly_fields = ("created_at", "updated_at")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product", "quantity", "price_at_purchase", "subtotal")
    can_delete = False

    def subtotal(self, obj):
        return obj.subtotal


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "full_name", "email", "status", "total", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("full_name", "email", "stripe_payment_intent_id")
    date_hierarchy = "created_at"
    readonly_fields = (
        "stripe_payment_intent_id",
        "total",
        "created_at",
        "updated_at",
    )
    inlines = [OrderItemInline]
    fieldsets = (
        ("Customer", {"fields": ("user", "full_name", "email")}),
        (
            "Shipping",
            {
                "fields": (
                    "shipping_address",
                    "shipping_city",
                    "shipping_postcode",
                    "shipping_country",
                )
            },
        ),
        ("Order", {"fields": ("status", "total", "notes")}),
        (
            "Payment",
            {"fields": ("stripe_payment_intent_id",), "classes": ("collapse",)},
        ),
        (
            "Timestamps",
            {"fields": ("created_at", "updated_at"), "classes": ("collapse",)},
        ),
    )
