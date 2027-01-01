import json
from difflib import get_close_matches
import hashlib
import hmac
import base64
import os
import re
import time
from datetime import date
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError

from django.http import JsonResponse
from django.db.models import Q
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST
from .models import Booking, BookingEnquiry, Coupon, DepartureHub, Payment, TravelPackage, WishlistItem
from .serializers import EmailTokenObtainPairSerializer, RegisterSerializer
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    return Response({"id": user.pk, "name": user.first_name, "email": user.email}, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def current_user(request):
    return Response({"id": request.user.pk, "name": request.user.first_name, "email": request.user.email})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def wishlist(request):
    if request.method == "GET":
        items = WishlistItem.objects.filter(user=request.user).select_related("package").prefetch_related("package__departure_hubs")
        return Response({"count": len(items), "results": [package_payload(item.package) for item in items]})

    slug = str(request.data.get("package_slug", "")).strip()
    try:
        package = TravelPackage.objects.get(slug=slug, is_active=True)
    except TravelPackage.DoesNotExist:
        return Response({"error": "Choose a valid travel package."}, status=status.HTTP_404_NOT_FOUND)
    item, created = WishlistItem.objects.get_or_create(user=request.user, package=package)
    return Response(package_payload(item.package), status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def remove_wishlist_item(request, slug):
    deleted, _ = WishlistItem.objects.filter(user=request.user, package__slug=slug).delete()
    if not deleted:
        return Response({"error": "Saved package not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(status=status.HTTP_204_NO_CONTENT)


def booking_payload(booking):
    return {
        "id": booking.pk,
        "package_slug": booking.package.slug,
        "package_title": booking.package.title,
        "guests": booking.guests,
        "departure_hub": booking.departure_hub.code,
        "travel_date": booking.travel_date.isoformat() if booking.travel_date else None,
        "price_per_person_inr": booking.price_per_person_inr,
        "coupon_code": booking.coupon_code,
        "discount_inr": booking.discount_inr,
        "total_inr": booking.total_inr,
        "status": booking.status,
        "created_at": booking.created_at.isoformat(),
    }


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_bookings(request):
    bookings = Booking.objects.filter(user=request.user).select_related("package", "departure_hub")
    return Response({"count": len(bookings), "results": [booking_payload(booking) for booking in bookings]})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_booking(request):
    slug = str(request.data.get("package_slug", "")).strip()
    try:
        package = TravelPackage.objects.get(slug=slug, is_active=True)
    except TravelPackage.DoesNotExist:
        return Response({"error": "Choose a valid travel package."}, status=status.HTTP_404_NOT_FOUND)

    try:
        guests = int(request.data.get("guests", 1))
    except (TypeError, ValueError):
        return Response({"error": "Guest count must be a whole number."}, status=status.HTTP_400_BAD_REQUEST)
    if not 1 <= guests <= 30:
        return Response({"error": "Guest count must be between 1 and 30."}, status=status.HTTP_400_BAD_REQUEST)

    hub_code = str(request.data.get("departure_hub", "")).strip().upper()
    try:
        hub = DepartureHub.objects.get(code=hub_code)
    except DepartureHub.DoesNotExist:
        return Response({"error": "Choose a valid departure hub."}, status=status.HTTP_400_BAD_REQUEST)
    if not package.departure_hubs.filter(pk=hub.pk).exists():
        return Response({"error": "This package is not available from that departure hub."}, status=status.HTTP_400_BAD_REQUEST)

    raw_date = request.data.get("travel_date")
    try:
        travel_date = date.fromisoformat(raw_date) if raw_date else None
    except (TypeError, ValueError):
        return Response({"error": "Travel date must use YYYY-MM-DD."}, status=status.HTTP_400_BAD_REQUEST)
    if travel_date and travel_date < date.today():
        return Response({"error": "Travel date cannot be in the past."}, status=status.HTTP_400_BAD_REQUEST)

    coupon_code = str(request.data.get("coupon_code", "")).strip().upper()
    subtotal = package.price_inr * guests
    try:
        coupon_code, discount = coupon_discount(subtotal, coupon_code)
    except ValueError as error:
        return Response({"error": str(error)}, status=status.HTTP_400_BAD_REQUEST)

    booking = Booking.objects.create(
        user=request.user,
        package=package,
        departure_hub=hub,
        guests=guests,
        travel_date=travel_date,
        price_per_person_inr=package.price_inr,
        coupon_code=coupon_code,
        discount_inr=discount,
        total_inr=subtotal - discount,
    )
    return Response(booking_payload(booking), status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def stripe_create_checkout(request, booking_id):
    try:
        booking = Booking.objects.select_related("package").get(pk=booking_id, user=request.user)
    except Booking.DoesNotExist:
        return Response({"error": "Booking not found."}, status=status.HTTP_404_NOT_FOUND)
    if booking.status == "paid":
        return Response({"error": "This booking is already paid."}, status=status.HTTP_400_BAD_REQUEST)

    key_secret = os.environ.get("STRIPE_SECRET_KEY", "").strip()
    if not key_secret:
        return Response({"error": "Stripe test key is not configured yet. Add STRIPE_SECRET_KEY to your local environment."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    frontend_url = os.environ.get("FRONTEND_BASE_URL", "http://127.0.0.1:5173").rstrip("/")
    payload = urlencode({
            "mode": "payment",
            "success_url": f"{frontend_url}/account?stripe_session_id={{CHECKOUT_SESSION_ID}}",
            "cancel_url": f"{frontend_url}/account?stripe_cancelled=1",
            "client_reference_id": str(booking.pk),
            "customer_email": request.user.email,
            "metadata[booking_id]": str(booking.pk),
            "line_items[0][quantity]": "1",
            "line_items[0][price_data][currency]": "inr",
            "line_items[0][price_data][unit_amount]": str(booking.total_inr * 100),
            "line_items[0][price_data][product_data][name]": booking.package.title,
    }).encode("utf-8")
    auth = base64.b64encode(f"{key_secret}:".encode("utf-8")).decode("ascii")
    api_request = Request(
        "https://api.stripe.com/v1/checkout/sessions",
        data=payload,
        headers={"Authorization": f"Basic {auth}", "Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    try:
        with urlopen(api_request, timeout=15) as response:
            checkout_session = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError):
        return Response({"error": "Stripe could not create the test checkout. Check the test key and try again."}, status=status.HTTP_502_BAD_GATEWAY)
    payment = Payment.objects.create(booking=booking, provider="stripe", order_id=checkout_session["id"], amount_inr=booking.total_inr)
    booking.status = "payment_pending"
    booking.save(update_fields=["status"])
    return Response({"checkout_url": checkout_session["url"], "session_id": payment.order_id, "booking_id": booking.pk})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def stripe_confirm_checkout(request):
    session_id = str(request.query_params.get("session_id", "")).strip()
    key_secret = os.environ.get("STRIPE_SECRET_KEY", "").strip()
    if not key_secret:
        return Response({"error": "Stripe test key is not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    try:
        payment = Payment.objects.select_related("booking").get(order_id=session_id, provider="stripe", booking__user=request.user)
    except Payment.DoesNotExist:
        return Response({"error": "Stripe checkout was not found for this account."}, status=status.HTTP_404_NOT_FOUND)
    auth = base64.b64encode(f"{key_secret}:".encode("utf-8")).decode("ascii")
    api_request = Request(f"https://api.stripe.com/v1/checkout/sessions/{session_id}", headers={"Authorization": f"Basic {auth}"})
    try:
        with urlopen(api_request, timeout=15) as response:
            session = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError):
        return Response({"error": "Stripe could not confirm this checkout yet."}, status=status.HTTP_502_BAD_GATEWAY)
    if session.get("client_reference_id") != str(payment.booking_id) or session.get("payment_status") != "paid":
        return Response({"error": "Stripe has not marked this test payment paid."}, status=status.HTTP_400_BAD_REQUEST)
    payment.payment_id = session.get("payment_intent", "") or ""
    payment.status = "paid"
    payment.save(update_fields=["payment_id", "status", "updated_at"])
    payment.booking.status = "paid"
    payment.booking.save(update_fields=["status"])
    return Response({"ok": True, "booking_id": payment.booking_id, "status": "paid"})


@csrf_exempt
@require_POST
def stripe_webhook(request):
    secret = os.environ.get("STRIPE_WEBHOOK_SECRET", "").strip()
    if not secret:
        return JsonResponse({"error": "Webhook secret is not configured."}, status=503)
    signature_header = request.headers.get("Stripe-Signature", "")
    parts = dict(part.split("=", 1) for part in signature_header.split(",") if "=" in part)
    timestamp = parts.get("t", "")
    signatures = [part.split("=", 1)[1] for part in signature_header.split(",") if part.startswith("v1=")]
    try:
        timestamp_value = int(timestamp)
    except ValueError:
        return JsonResponse({"error": "Invalid webhook signature."}, status=400)
    if abs(time.time() - timestamp_value) > 300:
        return JsonResponse({"error": "Webhook signature expired."}, status=400)
    expected = hmac.new(secret.encode(), f"{timestamp}.".encode() + request.body, hashlib.sha256).hexdigest()
    if not any(hmac.compare_digest(expected, signature) for signature in signatures):
        return JsonResponse({"error": "Invalid webhook signature."}, status=400)
    try:
        event = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON."}, status=400)
    name = event.get("type")
    session = event.get("data", {}).get("object", {})
    session_id = session.get("id")
    if not session_id:
        return JsonResponse({"ok": True})
    payment = Payment.objects.select_related("booking").filter(order_id=session_id, provider="stripe").first()
    if payment:
        if name in {"checkout.session.completed", "checkout.session.async_payment_succeeded"} and session.get("payment_status") == "paid":
            payment.status = "paid"
            payment.payment_id = session.get("payment_intent", "") or payment.payment_id
            payment.booking.status = "paid"
            payment.booking.save(update_fields=["status"])
        elif name == "checkout.session.async_payment_failed" and payment.status != "paid":
            payment.status = "failed"
        payment.save(update_fields=["status", "payment_id", "updated_at"])
    return JsonResponse({"ok": True})

@require_GET
def health(request):
    return JsonResponse({"status": "ok", "service": "Malabar Voyages API"})


def package_payload(package):
    return {
        "slug": package.slug,
        "title": package.title,
        "link": f"/package/{package.slug}",
        "image": package.image,
        "alt": package.alt,
        "duration": f"{package.days}D / {package.nights}N",
        "route": package.route,
        "features": package.features,
        "price": f"₹{package.price_inr:,}",
        "price_inr": package.price_inr,
        "scope": package.scope,
        "departure_hubs": [hub.code for hub in package.departure_hubs.all()],
        "visa_status": package.visa_status,
        "visa_label": {
            "not_required": "Visa Not Required",
            "visa_free": "Visa-Free",
            "e_visa": "E-Visa",
            "visa_assisted": "Visa Assistance",
        }[package.visa_status],
        "malayalam_guide_available": package.malayalam_guide_available,
        "kerala_food_available": package.kerala_food_available,
        "itinerary": package.itinerary,
        "inclusions": package.inclusions,
        "exclusions": package.exclusions,
    }


@require_GET
def package_list(request):
    packages = TravelPackage.objects.filter(is_active=True).prefetch_related("departure_hubs")
    scope = request.GET.get("scope", "").strip().lower()
    if scope == "world":
        scope = "international"
    if scope and scope not in {"kerala", "india", "international"}:
        return JsonResponse({"error": "Scope must be kerala, india, or international."}, status=400)
    if scope:
        packages = packages.filter(scope=scope)

    departure_hub = request.GET.get("departure_hub", "").strip().upper()
    if departure_hub:
        if departure_hub not in {"COK", "CCJ", "CNN", "TRV"}:
            return JsonResponse({"error": "Departure hub must be COK, CCJ, CNN, or TRV."}, status=400)
        packages = packages.filter(departure_hubs__code=departure_hub).distinct()

    visa_status = request.GET.get("visa_status", "").strip().lower()
    valid_visa_statuses = {"not_required", "visa_free", "e_visa", "visa_assisted"}
    if visa_status:
        if visa_status not in valid_visa_statuses:
            return JsonResponse({"error": "Choose a valid visa status."}, status=400)
        packages = packages.filter(visa_status=visa_status)

    search = request.GET.get("search", "").strip()
    if search:
        packages = packages.filter(Q(title__icontains=search) | Q(route__icontains=search))

    numeric_filters = {}
    for parameter, field in (("min_price", "price_inr__gte"), ("max_price", "price_inr__lte"), ("min_days", "days__gte"), ("max_days", "days__lte")):
        raw_value = request.GET.get(parameter, "").strip()
        if not raw_value:
            continue
        try:
            numeric_filters[field] = int(raw_value)
        except ValueError:
            return JsonResponse({"error": f"{parameter} must be a whole number."}, status=400)
        if numeric_filters[field] < 0:
            return JsonResponse({"error": f"{parameter} cannot be negative."}, status=400)
    if "price_inr__gte" in numeric_filters and "price_inr__lte" in numeric_filters and numeric_filters["price_inr__gte"] > numeric_filters["price_inr__lte"]:
        return JsonResponse({"error": "min_price cannot be greater than max_price."}, status=400)
    packages = packages.filter(**numeric_filters)

    results = [package_payload(package) for package in packages]
    return JsonResponse({"count": len(results), "results": results})


@require_GET
def package_detail(request, slug):
    try:
        package = TravelPackage.objects.prefetch_related("departure_hubs").get(slug=slug, is_active=True)
    except TravelPackage.DoesNotExist:
        return JsonResponse({"error": "Package not found."}, status=404)
    return JsonResponse(package_payload(package))


def coupon_discount(subtotal, code):
    if not code:
        return "", 0
    try:
        coupon = Coupon.objects.get(code=code, is_active=True)
    except Coupon.DoesNotExist:
        raise ValueError("That coupon code is invalid or inactive.")
    today = date.today()
    if coupon.valid_from and today < coupon.valid_from:
        raise ValueError("That coupon is not active yet.")
    if coupon.valid_until and today > coupon.valid_until:
        raise ValueError("That coupon has expired.")
    if not 1 <= coupon.percent_off <= 100:
        raise ValueError("That coupon is not configured correctly.")
    discount = subtotal * coupon.percent_off // 100
    if coupon.max_discount_inr is not None:
        discount = min(discount, coupon.max_discount_inr)
    return coupon.code, discount


@csrf_exempt
@require_POST
def pricing_quote(request):
    try:
        data = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON."}, status=400)

    slug = str(data.get("package_slug", "")).strip()
    try:
        package = TravelPackage.objects.get(slug=slug, is_active=True)
    except TravelPackage.DoesNotExist:
        return JsonResponse({"error": "Choose a valid travel package."}, status=404)

    try:
        guests = int(data.get("guests", 1))
    except (TypeError, ValueError):
        return JsonResponse({"error": "Guest count must be a whole number."}, status=400)
    if not 1 <= guests <= 30:
        return JsonResponse({"error": "Guest count must be between 1 and 30."}, status=400)

    departure_hub = str(data.get("departure_hub", "")).strip().upper()
    if not departure_hub:
        return JsonResponse({"error": "Choose a departure hub."}, status=400)
    if not package.departure_hubs.filter(code=departure_hub).exists():
        return JsonResponse({"error": "This package is not available from that departure hub."}, status=400)

    subtotal = package.price_inr * guests
    coupon_code = str(data.get("coupon_code", "")).strip().upper()
    try:
        coupon_code, discount = coupon_discount(subtotal, coupon_code)
    except ValueError as error:
        return JsonResponse({"error": str(error)}, status=400)
    return JsonResponse({
        "package_slug": package.slug,
        "package_title": package.title,
        "guests": guests,
        "departure_hub": departure_hub,
        "price_per_person_inr": package.price_inr,
        "subtotal_inr": subtotal,
        "coupon_code": coupon_code,
        "discount_inr": discount,
        "total_inr": subtotal - discount,
        "currency": "INR",
    })

@csrf_exempt
@require_POST
def booking_enquiry(request):
    try:
        data = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON."}, status=400)
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip()
    package = str(data.get("package", "")).strip()
    if not name or not email or not package or "@" not in email:
        return JsonResponse({"error": "Name, valid email, and package are required."}, status=400)
    try:
        travellers = int(data.get("travellers", 1))
    except (TypeError, ValueError):
        travellers = 0
    if not 1 <= travellers <= 30:
        return JsonResponse({"error": "Travellers must be between 1 and 30."}, status=400)
    travel_date = data.get("travel_date") or None
    if travel_date:
        try:
            date.fromisoformat(travel_date)
        except (TypeError, ValueError):
            return JsonResponse({"error": "Travel date must use YYYY-MM-DD."}, status=400)
    enquiry = BookingEnquiry.objects.create(
        name=name, email=email, phone=str(data.get("phone", ""))[:30],
        package=package, travel_date=travel_date, travellers=travellers,
        message=str(data.get("message", ""))[:5000],
    )
    return JsonResponse({"ok": True, "id": enquiry.pk, "message": "Enquiry received."}, status=201)

KNOWLEDGE = [
    {"title": "Munnar & Wayanad Escape", "text": "5 days / 4 nights. Tea gardens to rainforest trails. Includes hotel stay with breakfast, private cab and transfers, guided plantation visit and trekking. From ₹14,999 per person.", "url": "/package/munnar-wayanad-escape"},
    {"title": "Backwaters & Beaches", "text": "4 days / 3 nights. Alleppey houseboat to Kovalam shore. Includes overnight houseboat cruise, beach resort stay and all meals. From ₹12,499 per person.", "url": "/package/backwaters-beaches"},
    {"title": "Kerala Grand Tour", "text": "7 days / 6 nights. Munnar, Thekkady, Alleppey and Kovalam. Includes hotels across all four stops, Periyar wildlife safari and dedicated travel manager. From ₹27,999 per person.", "url": "/package/kerala-grand-tour"},
    {"title": "Golden Triangle Tour", "text": "6 days / 5 nights. Delhi, Agra and Jaipur. Includes sunrise Taj Mahal visit, heritage hotel stays and AC coach between cities. From ₹22,499 per person.", "url": "/package/golden-triangle-tour"},
    {"title": "Bali Honeymoon Special", "text": "6 days / 5 nights. Ubud rice terraces to Seminyak beach. Includes private villa with pool, candlelight dinner, airport transfers and visa help. From ₹64,999 per person.", "url": "/package/bali-honeymoon-special"},
    {"title": "Maldives Overwater Getaway", "text": "4 days / 3 nights. Private lagoon-view villa stay. Includes overwater villa, daily breakfast, speedboat transfers and snorkelling session. From ₹89,999 per person.", "url": "/package/maldives-overwater-getaway"},
    {"title": "Malabar Heritage & Theyyam", "text": "3 days / 2 nights. Kozhikode, Thalassery and Kannur heritage route with a scheduled Theyyam cultural experience, Malayalam-speaking guide and Malabari food stops. From ₹12,999 per person.", "url": "/package/malabar-heritage-theyyam"},
    {"title": "Wayanad Forest & Waterfalls", "text": "4 days / 3 nights. Hill resort stay, guided nature walk and waterfall visit, with Malayalam-speaking guide and Kerala food available. From ₹14,999 per person.", "url": "/package/wayanad-forest-waterfalls"},
    {"title": "Goa Coast Break", "text": "4 days / 3 nights. Old Goa, Panaji and North Goa beaches with a heritage walk and beach day. From ₹19,999 per person.", "url": "/package/goa-coast-break"},
    {"title": "Kashmir Valley Escape", "text": "6 days / 5 nights. Srinagar, Gulmarg and Pahalgam with valley stays and scenic day trips. From ₹45,999 per person.", "url": "/package/kashmir-valley-escape"},
    {"title": "Himachal Mountain Retreat", "text": "5 days / 4 nights. Shimla, Kullu and Manali with mountain-view stays, local sightseeing and scenic road transfers. From ₹32,999 per person.", "url": "/package/himachal-mountain-retreat"},
    {"title": "Rajasthan Royal Circuit", "text": "7 days / 6 nights. Jaipur, Jodhpur and Udaipur with heritage stays, fort visits and intercity transfers. From ₹38,999 per person.", "url": "/package/rajasthan-royal-circuit"},
    {"title": "Dubai City & Desert", "text": "5 days / 4 nights. Dubai city, desert safari and marina with visa assistance. From ₹57,999 per person.", "url": "/package/dubai-city-desert"},
    {"title": "Booking and custom trips", "text": "Choose a package and send an enquiry with travel date and traveller count. The travel team contacts you to confirm details. Packages can be adjusted; ask the team through the contact form. Cancellation or change options depend on the booking; contact the team.", "url": "/packages"},
]

def retrieve(query, limit=3):
    aliases = {
        "munnar": ["മുന്നാർ", "munnar"], "wayanad": ["വയനാട്", "wayanad"],
        "kerala": ["കേരള", "കേരളം", "kerala"], "bali": ["ബാലി", "bali"],
        "maldives": ["മാലിദ്വീപ്", "മാൽഡീവ്സ്", "maldives"], "goa": ["ഗോവ", "goa"],
        "kashmir": ["കാശ്മീർ", "കശ്മീർ", "kashmir"], "dubai": ["ദുബായ്", "dubai"],
        "package": ["പാക്കേജ്", "പാക്കേജുകൾ", "package", "packages"],
        "price": ["വില", "ചെലവ്", "rate", "cost", "price"],
        "include": ["ഉൾപ്പെടും", "ഉൾപ്പെടുത്തിയ", "included", "includes"],
        "booking": ["ബുക്ക്", "ബുക്കിംഗ്", "book", "booking"],
        "days": ["ദിവസം", "ദിവസങ്ങൾ", "days", "duration"],
        "visa": ["വിസ", "visa"], "food": ["ഭക്ഷണം", "food", "meals"],
        "discount": ["കിഴിവ്", "കൂപ്പൺ", "coupon", "discount"],
    }
    normalized_query = query.lower()
    for english, words in aliases.items():
        if any(word in normalized_query for word in words):
            normalized_query += f" {english}"
    terms = set(re.findall(r"[a-z0-9]+", normalized_query))
    ranked = []
    for doc in KNOWLEDGE:
        words = set(re.findall(r"[a-z0-9]+", (doc["title"] + " " + doc["text"]).lower()))
        score = len(terms & words)
        for term in terms - words:
            if len(term) >= 4 and get_close_matches(term, words, n=1, cutoff=0.78):
                score += 1
        if score:
            ranked.append((score, doc))
    return [doc for _, doc in sorted(ranked, key=lambda item: item[0], reverse=True)[:limit]]

@csrf_exempt
@require_POST
def rag_chat(request):
    try:
        data = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON."}, status=400)
    question = str(data.get("message", "")).strip()[:1200]
    if not question:
        return JsonResponse({"error": "Please enter a question."}, status=400)
    normalized = question.lower().strip()
    page_routes = {
        "gallery": (("gallery", "gellary", "photos", "pictures", "ഗാലറി", "ഫോട്ടോ"), "/gellary", "Opening the gallery for you."),
        "packages": (("package", "packages", "trip", "പാക്കേജ്", "യാത്രാ പാക്കേജ്"), "/packages", "Opening our travel packages."),
        "destinations": (("destination", "destinations", "places", "സ്ഥലം", "സ്ഥലങ്ങൾ", "ഡെസ്റ്റിനേഷൻ"), "/destinations", "Opening our destinations."),
        "contact": (("contact", "support", "team", "ബന്ധപ്പെടുക", "കോൺടാക്ട്"), "/contact", "Opening our contact page."),
        "about": (("about", "company", "ഞങ്ങളെക്കുറിച്ച്", "ഞങ്ങളുടെ കമ്പനി"), "/about", "Opening our About Us page."),
        "home": (("home", "homepage", "ഹോം", "മുഖപ്പേജ്"), "/", "Taking you to the homepage."),
        "account": (("account", "login", "sign in", "register", "profile", "അക്കൗണ്ട്", "ലോഗിൻ"), "/account", "Opening your account page."),
        "payment": (("payment", "pay", "checkout", "പേയ്മെന്റ്", "പണമടയ്ക്ക", "പണം അടയ്ക്ക"), "/packages", "To pay, first choose a package, sign in, and request a trip. Then you can open the Stripe test checkout."),
    }
    if any(phrase in normalized for phrase in ("who are you", "about us", "about your company", "your company", "നിങ്ങളെക്കുറിച്ച്", "നിങ്ങളുടെ കമ്പനി", "ആരാണ് നിങ്ങൾ")):
        return JsonResponse({"answer": "Malabar Voyages is a travel company based in Kochi, Kerala. We offer planned journeys across Kerala, India, and international destinations, with local guidance and custom trip options. Visit our About Us page to learn more.", "navigate_to": "/about", "sources": ["/about"]})
    navigation_request = any(phrase in normalized for phrase in ("open", "go to", "show", "take me", "navigate", "move to", "തുറക്ക", "കാണിക്ക", "പോകൂ", "കൊണ്ടുപോ"))
    if navigation_request:
        for keywords, url, message in page_routes.values():
            if any(keyword in normalized for keyword in keywords):
                return JsonResponse({"answer": message, "navigate_to": url, "sources": [url]})
    greeting_words = {"hi", "hello", "hey", "good morning", "good afternoon", "good evening", "ഹായ്", "ഹലോ", "നമസ്കാരം", "സുഖമാണോ"}
    if normalized in greeting_words or (len(normalized.split()) <= 3 and any(word in normalized for word in ("ഹായ്", "ഹലോ", "നമസ്കാരം"))):
        answer = "നമസ്കാരം! Malabar Voyages-ലേക്ക് സ്വാഗതം. കേരളം, ഇന്ത്യ, വിദേശ യാത്രാ പാക്കേജുകൾ, വില, യാത്രാ ദിവസങ്ങൾ, ഉൾപ്പെടുന്ന സൗകര്യങ്ങൾ, ബുക്കിംഗ് എന്നിവയെക്കുറിച്ച് മലയാളത്തിലോ English-ലോ ചോദിക്കാം."
        if re.search(r"[a-z]", normalized) and not re.search(r"[\u0D00-\u0D7F]", normalized):
            answer = "Hello! Welcome to Malabar Voyages. Ask me in English or Malayalam about Kerala, India, and international packages, prices, trip length, inclusions, or booking."
        return JsonResponse({"answer": answer, "sources": ["/packages"]})
    docs = retrieve(question)
    if not docs:
        if re.search(r"[\u0D00-\u0D7F]", question):
            answer = "ക്ഷമിക്കണം, ഈ വിവരമിപ്പോൾ ഞങ്ങളുടെ യാത്രാ വിവരങ്ങളിൽ കണ്ടെത്താനായില്ല. യാത്രാ തീയതി, ആളുകളുടെ എണ്ണം, ഇഷ്ടമുള്ള സ്ഥലം എന്നിവ പറഞ്ഞാൽ ലഭ്യമായ പാക്കേജുകൾ നോക്കാൻ സഹായിക്കാം. അല്ലെങ്കിൽ Contact പേജിലൂടെ ഞങ്ങളുടെ ടീമിനോട് ചോദിക്കൂ."
        else:
            answer = "Sorry, I’m here to help with Malabar Voyages, our destinations, packages, and trip planning. I don’t have reliable information about that topic. Tell me where you’d like to travel, your dates, or what kind of trip you prefer, and I’ll help you find a suitable package."
        return JsonResponse({"answer": answer, "sources": ["/contact"]})
    wants_plan = any(word in normalized for word in ("plan", "itinerary", "schedule", "route", "പ്ലാൻ", "പ്ലാന്", "യാത്രാ പദ്ധതി", "യാത്ര പ്ലാൻ", "ദിവസത്തെ യാത്ര"))
    if wants_plan and len(docs) == 1 and docs[0]["url"].startswith("/package/"):
        answer = f"Here is a simple draft based on the listed package: {docs[0]['title']}.\n\n{docs[0]['text']}\n\nUse the package page to review its itinerary and inclusions. This is a starting plan; please confirm dates and availability with our team."
        if re.search(r"[\u0D00-\u0D7F]", question):
            answer = f"ഈ പാക്കേജിൽ നൽകിയ വിവരങ്ങൾ അടിസ്ഥാനമാക്കിയുള്ള ഒരു ലളിതമായ യാത്രാ രൂപരേഖ: {docs[0]['title']}\n\n{docs[0]['text']}\n\nപാക്കേജ് പേജിൽ ദിവസേനയുള്ള യാത്രാവിവരവും ഉൾപ്പെടുന്ന സൗകര്യങ്ങളും നോക്കാം. തീയതിയും ലഭ്യതയും ഞങ്ങളുടെ ടീമുമായി ഉറപ്പാക്കണം."
    else:
        answer = "\n\n".join(f"{doc['title']}: {doc['text']}" for doc in docs)
    return JsonResponse({"answer": answer, "sources": [doc["url"] for doc in docs]})
