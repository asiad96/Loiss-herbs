from decimal import Decimal
from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from django.utils.text import slugify


class Category(models.Model):
    """
    A grouping of products — e.g. Dried Herbs, Tinctures, Teas, Blends.
    """

    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to="store/categories/", blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    """
    A herbal product sold in the shop. Each product belongs to one category.

    Inventory is tracked via stock_count, except for items flagged
    is_made_to_order — those are always available regardless of stock.
    """

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="products",
        help_text="PROTECT prevents deleting a category that still has products",
    )
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    description = models.TextField()
    price = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    stock_count = models.PositiveIntegerField(
        default=0,
        help_text="Ignored when 'is made to order' is enabled",
    )
    is_made_to_order = models.BooleanField(
        default=False,
        help_text="If true, the product is always available regardless of stock count",
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Inactive products are hidden from the shop",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    @property
    def is_in_stock(self):
        return self.is_made_to_order or self.stock_count > 0

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    """
    A product can have multiple images. One can be flagged primary —
    that's the one shown on listings and as the main product image.
    """

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField(upload_to="store/products/")
    alt_text = models.CharField(
        max_length=200,
        blank=True,
        help_text="Description for screen readers and SEO",
    )
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_primary", "created_at"]

    def __str__(self):
        return f"Image for {self.product.name}"


class Cart(models.Model):
    """
    A shopping cart. Either belongs to a logged-in user, or is tied to
    an anonymous session (for guests browsing without an account).
    """

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="cart",
    )
    session_key = models.CharField(
        max_length=40,
        blank=True,
        db_index=True,
        help_text="Used for guest carts (matches Django's session key)",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def total(self):
        return sum(item.subtotal for item in self.items.all())

    @property
    def item_count(self):
        return sum(item.quantity for item in self.items.all())

    def __str__(self):
        owner = self.user.username if self.user else f"guest:{self.session_key[:8]}"
        return f"Cart ({owner})"


class CartItem(models.Model):
    """A single line in a cart: a product + a quantity."""

    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(
        default=1,
        validators=[MinValueValidator(1)],
    )
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # A product appears at most once per cart — adding the same product
        # again should bump the quantity, not create a second row.
        unique_together = [("cart", "product")]

    @property
    def subtotal(self):
        return self.product.price * self.quantity

    def __str__(self):
        return f"{self.quantity} × {self.product.name}"


class Order(models.Model):
    """
    A completed checkout. Once created, prices and quantities are locked in
    via OrderItem.price_at_purchase so later price changes don't affect
    historical orders.
    """

    STATUS_CHOICES = [
        ("pending", "Pending payment"),
        ("paid", "Paid"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
        ("refunded", "Refunded"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
        help_text="Null for guest checkouts",
    )

    # Contact + shipping details captured at checkout. Stored on the order
    # itself so it's preserved even if the user later changes their account.
    email = models.EmailField()
    full_name = models.CharField(max_length=200)
    shipping_address = models.CharField(max_length=255)
    shipping_city = models.CharField(max_length=100)
    shipping_postcode = models.CharField(max_length=20)
    shipping_country = models.CharField(max_length=100)

    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="pending"
    )
    total = models.DecimalField(max_digits=10, decimal_places=2)
    stripe_payment_intent_id = models.CharField(
        max_length=255, blank=True, db_index=True
    )

    notes = models.TextField(blank=True, help_text="Customer notes for the herbalist")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def recalculate_total(self):
        """Recompute total from current line items."""
        self.total = sum(item.subtotal for item in self.items.all())
        self.save(update_fields=["total", "updated_at"])

    def __str__(self):
        return f"Order #{self.pk} — {self.full_name} ({self.status})"


class OrderItem(models.Model):
    """
    A line in an order. price_at_purchase is a snapshot of the product price
    at checkout time — it stays fixed even if the product price changes later.
    """

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    price_at_purchase = models.DecimalField(max_digits=8, decimal_places=2)

    @property
    def subtotal(self):
        return self.price_at_purchase * self.quantity

    def __str__(self):
        return f"{self.quantity} × {self.product.name} @ {self.price_at_purchase}"
