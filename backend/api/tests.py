import json
from django.test import Client, TestCase
from .models import Coupon, DepartureHub, TravelPackage


class ApiTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.hub = DepartureHub.objects.create(code="COK", name="Kochi")
        self.package = TravelPackage.objects.create(slug="munnar-escape", title="Munnar Escape", scope="kerala", days=3, nights=2, route="Kochi - Munnar", price_inr=14999, image="/media/munnar.jpeg", alt="Munnar hills", is_active=True)
        self.package.departure_hubs.add(self.hub)
        self.coupon = Coupon.objects.create(code="WELCOME10", percent_off=10, is_active=True)

    def test_pricing_quote_server_side_total(self):
        response = self.client.post("/api/pricing/quote/", data=json.dumps({"package_slug": "munnar-escape", "guests": 2, "departure_hub": "COK"}), content_type="application/json")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["subtotal_inr"], 29998)
        self.assertEqual(data["discount_inr"], 0)
        self.assertEqual(data["total_inr"], 29998)
        self.assertEqual(data["currency"], "INR")

    def test_pricing_quote_with_welcome10_coupon(self):
        response = self.client.post("/api/pricing/quote/", data=json.dumps({"package_slug": "munnar-escape", "guests": 2, "departure_hub": "COK", "coupon_code": "WELCOME10"}), content_type="application/json")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["coupon_code"], "WELCOME10")
        self.assertEqual(data["discount_inr"], 2999)
        self.assertEqual(data["total_inr"], 26999)

    def test_pricing_quote_rejects_invalid_coupon(self):
        response = self.client.post("/api/pricing/quote/", data=json.dumps({"package_slug": "munnar-escape", "guests": 2, "departure_hub": "COK", "coupon_code": "INVALID"}), content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.json())

    def test_packages_rejects_min_price_greater_than_max_price(self):
        response = self.client.get("/api/packages/?min_price=30000&max_price=10000")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"], "min_price cannot be greater than max_price.")

    def test_chat_reads_live_db_and_returns_unmatched_fallback(self):
        matched_response = self.client.post("/api/chat/", data=json.dumps({"message": "Munnar Escape price"}), content_type="application/json")
        self.assertEqual(matched_response.status_code, 200)
        matched_data = matched_response.json()
        self.assertIs(matched_data["matched"], True)
        self.assertIn("14,999", matched_data["answer"])

        unmatched_response = self.client.post("/api/chat/", data=json.dumps({"message": "quantum physics teleportation"}), content_type="application/json")
        self.assertEqual(unmatched_response.status_code, 200)
        unmatched_data = unmatched_response.json()
        self.assertIs(unmatched_data["matched"], False)
        self.assertIn("/contact", unmatched_data["sources"])
