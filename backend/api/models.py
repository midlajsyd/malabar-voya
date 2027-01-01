from django.conf import settings
from django.db import models


class DepartureHub(models.Model):
    code = models.CharField(max_length=3, unique=True)
    name = models.CharField(max_length=80)

    class Meta:
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} — {self.name}"


class BookingEnquiry(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=30, blank=True)
    package = models.CharField(max_length=160)
    travel_date = models.DateField(null=True, blank=True)
    travellers = models.PositiveSmallIntegerField(default=1)
    message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.package} — {self.name}"


class TravelPackage(models.Model):
    SCOPE_CHOICES = [
        ("kerala", "Kerala"),
        ("india", "India"),
        ("international", "International"),
    ]

    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=160)
    scope = models.CharField(max_length=20, choices=SCOPE_CHOICES)
    days = models.PositiveSmallIntegerField()
    nights = models.PositiveSmallIntegerField()
    route = models.CharField(max_length=240)
    price_inr = models.PositiveIntegerField()
    itinerary = models.JSONField(default=list)
    inclusions = models.JSONField(default=list)
    exclusions = models.JSONField(default=list)
    image = models.CharField(max_length=255)
    alt = models.CharField(max_length=180)
    features = models.JSONField(default=list)
    departure_hubs = models.ManyToManyField(DepartureHub, related_name="packages", blank=True)
    malayalam_guide_available = models.BooleanField(default=False)
    kerala_food_available = models.BooleanField(default=False)
    visa_status = models.CharField(
        max_length=20,
        choices=[
            ("not_required", "Not Required"),
            ("visa_free", "Visa-Free"),
            ("e_visa", "E-Visa"),
            ("visa_assisted", "Visa Assisted"),
        ],
        default="not_required",
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.title


class WishlistItem(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wishlist_items")
    package = models.ForeignKey(TravelPackage, on_delete=models.CASCADE, related_name="wishlist_items")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "package"], name="unique_user_wishlist_package"),
        ]

    def __str__(self):
        return f"{self.user} saved {self.package}"


class Coupon(models.Model):
    code = models.CharField(max_length=32, unique=True)
    percent_off = models.PositiveSmallIntegerField()
    max_discount_inr = models.PositiveIntegerField(null=True, blank=True)
    valid_from = models.DateField(null=True, blank=True)
    valid_until = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.code


class Booking(models.Model):
    STATUS_CHOICES = [
        ("requested", "Requested"),
        ("confirmed", "Confirmed"),
        ("payment_pending", "Payment pending"),
        ("paid", "Paid"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings")
    package = models.ForeignKey(TravelPackage, on_delete=models.PROTECT, related_name="bookings")
    departure_hub = models.ForeignKey(DepartureHub, on_delete=models.PROTECT, related_name="bookings")
    guests = models.PositiveSmallIntegerField()
    travel_date = models.DateField(null=True, blank=True)
    price_per_person_inr = models.PositiveIntegerField()
    coupon_code = models.CharField(max_length=32, blank=True)
    discount_inr = models.PositiveIntegerField(default=0)
    total_inr = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="requested")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Booking #{self.pk} — {self.package.title}"


class Payment(models.Model):
    STATUS_CHOICES = [("created", "Created"), ("paid", "Paid"), ("failed", "Failed")]

    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name="payments")
    provider = models.CharField(max_length=20, default="stripe")
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="created")
    order_id = models.CharField(max_length=80, unique=True)
    payment_id = models.CharField(max_length=80, blank=True)
    amount_inr = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Payment for booking #{self.booking_id} — {self.status}"
