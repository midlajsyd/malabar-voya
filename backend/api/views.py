import json
import os
import re
from datetime import date
from urllib.request import Request, urlopen
from urllib.error import URLError

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST
from .models import BookingEnquiry

@require_GET
def health(request):
    return JsonResponse({"status": "ok", "service": "Malabar Voyages API"})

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
    {"title": "Booking and custom trips", "text": "Choose a package and send an enquiry with travel date and traveller count. The travel team contacts you to confirm details. Packages can be adjusted; ask the team through the contact form. Cancellation or change options depend on the booking; contact the team.", "url": "/packages"},
]

def retrieve(query, limit=3):
    terms = set(re.findall(r"[a-z0-9]+", query.lower()))
    ranked = []
    for doc in KNOWLEDGE:
        words = set(re.findall(r"[a-z0-9]+", (doc["title"] + " " + doc["text"]).lower()))
        score = len(terms & words)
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
    docs = retrieve(question)
    if not docs:
        return JsonResponse({"answer": "I couldn't find that in our trip information. Please ask our team on the contact page.", "sources": []})
    # Free retrieval-based response: return the matching knowledge snippets directly.
    answer = "\n\n".join(f"{doc['title']}: {doc['text']}" for doc in docs)
    return JsonResponse({"answer": answer, "sources": [doc["url"] for doc in docs]})
