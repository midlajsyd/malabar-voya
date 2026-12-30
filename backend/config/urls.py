from django.urls import path
from api.views import health, booking_enquiry, rag_chat

urlpatterns = [
    path("api/health/", health),
    path("api/bookings/", booking_enquiry),
    path("api/chat/", rag_chat),
]
