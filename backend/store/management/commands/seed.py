"""
Seed the database with sample data so the site can be previewed right away.

Run: python manage.py seed
"""

from datetime import time
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User

from store.models import Category, Product
from blog.models import BlogPost
from bookings.models import BusinessHours, Service


class Command(BaseCommand):
    help = "Seed the database with sample categories, products, services, hours, and a blog post."

    def handle(self, *args, **opts):
        self.stdout.write("Seeding sample data…")

        # Categories
        categories = {}
        for name, desc in [
            ("Dried Herbs", "Whole and cut dried herbs for teas and preparations."),
            ("Tinctures", "Alcohol-based herbal extracts in small dropper bottles."),
            ("Teas", "Ready-to-brew loose-leaf tea blends."),
            ("Blends", "Hand-crafted blends for specific needs."),
        ]:
            cat, _ = Category.objects.get_or_create(
                name=name, defaults={"description": desc}
            )
            categories[name] = cat

        # Products
        products = [
            ("Chamomile Flowers", "Dried Herbs", "16.00", 24, False,
             "Egyptian chamomile flowers, air-dried. Soothing for sleep and digestion."),
            ("Elderberry Syrup Tincture", "Tinctures", "24.00", 12, False,
             "Immune-supporting elderberry extract in a 2oz amber dropper bottle."),
            ("Lavender & Rose Tea", "Teas", "18.00", 15, False,
             "A gentle floral blend of lavender buds, rose petals, and chamomile."),
            ("Mushroom Immune Blend", "Blends", "32.00", 0, True,
             "Made-to-order blend of reishi, chaga, and turkey tail. Allow 5 days."),
            ("Nettle Leaf", "Dried Herbs", "14.00", 30, False,
             "Mineral-rich dried nettle for infusions."),
            ("Hawthorn Berry Tincture", "Tinctures", "22.00", 8, False,
             "Traditional heart-tonic tincture in a 1oz dropper bottle."),
        ]
        for name, cat_name, price, stock, mto, desc in products:
            Product.objects.get_or_create(
                name=name,
                defaults={
                    "category": categories[cat_name],
                    "description": desc,
                    "price": Decimal(price),
                    "stock_count": stock,
                    "is_made_to_order": mto,
                },
            )

        # Business hours — Mon through Fri, 9-5
        for day in range(0, 5):
            BusinessHours.objects.get_or_create(
                day=day,
                defaults={
                    "start_time": time(9, 0),
                    "end_time": time(17, 0),
                    "is_available": True,
                },
            )

        # Services
        for name, dur, price, desc in [
            ("Initial Consultation", 60, "95.00",
             "A full intake and personalised recommendations for first-time clients."),
            ("Follow-up", 30, "55.00",
             "Check in on how your protocol is working and adjust as needed."),
        ]:
            Service.objects.get_or_create(
                name=name,
                defaults={
                    "description": desc,
                    "duration": dur,
                    "price": Decimal(price),
                },
            )

        # Blog post — only if there's at least one user (needed as author)
        author = User.objects.filter(is_superuser=True).first()
        if author:
            BlogPost.objects.get_or_create(
                slug="welcome-to-the-journal",
                defaults={
                    "title": "Welcome to the Journal",
                    "author": author,
                    "content": (
                        "This is the first post in the Lois's Herbs journal. "
                        "Here I'll share thoughts on seasonal herbs, simple rituals, "
                        "and the practice of making medicine with my hands.\n\n"
                        "Thank you for being here."
                    ),
                    "status": "published",
                    "categories": "herbs",
                    "published_date": "2026-01-01",
                },
            )
        else:
            self.stdout.write(self.style.WARNING(
                "Skipped seeding a blog post — create a superuser first."
            ))

        self.stdout.write(self.style.SUCCESS("✓ Seed complete."))
