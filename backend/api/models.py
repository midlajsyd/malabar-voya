from django.db import models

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
