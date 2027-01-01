from django.db import migrations


PACKAGES = [
    {
        "slug": "malabar-heritage-theyyam",
        "title": "Malabar Heritage & Theyyam",
        "scope": "kerala",
        "days": 3,
        "nights": 2,
        "route": "Kozhikode · Thalassery · Kannur",
        "price_inr": 12999,
        "image": "/media/kerala.webp",
        "alt": "Kerala heritage journey",
        "features": ["Heritage stays", "Theyyam cultural experience", "Malabari food stops"],
        "departure_hubs": ["CCJ", "CNN"],
        "visa_status": "not_required",
        "malayalam_guide_available": True,
        "kerala_food_available": True,
        "itinerary": [("Day 1", "Arrive in Kozhikode and explore the historic coast."), ("Day 2", "Visit Thalassery and join a scheduled Theyyam cultural experience."), ("Day 3", "Explore Kannur before departure.")],
        "inclusions": ["Two nights in selected accommodation", "Local transfers", "Malayalam-speaking guide"],
        "exclusions": ["Travel to the departure hub", "Meals not listed", "Personal expenses"],
    },
    {
        "slug": "wayanad-forest-waterfalls",
        "title": "Wayanad Forest & Waterfalls",
        "scope": "kerala",
        "days": 4,
        "nights": 3,
        "route": "Kalpetta · waterfalls · rainforest trails",
        "price_inr": 14999,
        "image": "/media/wayanad.jpeg",
        "alt": "Wayanad forest and hills",
        "features": ["Hill resort stay", "Guided nature walk", "Waterfall visit"],
        "departure_hubs": ["COK", "CCJ"],
        "visa_status": "not_required",
        "malayalam_guide_available": True,
        "kerala_food_available": True,
        "itinerary": [("Day 1", "Travel to Wayanad and check in."), ("Day 2", "Visit a waterfall and nearby viewpoints."), ("Day 3", "Join a guided forest or plantation walk."), ("Day 4", "Return to your departure hub.")],
        "inclusions": ["Three nights in selected accommodation", "Local transfers", "Guided nature walk"],
        "exclusions": ["Travel to the departure hub", "Meals not listed", "Personal expenses"],
    },
    {
        "slug": "goa-coast-break",
        "title": "Goa Coast Break",
        "scope": "india",
        "days": 4,
        "nights": 3,
        "route": "Old Goa · Panaji · North Goa beaches",
        "price_inr": 19999,
        "image": "/media/goa.jpeg",
        "alt": "Goa coastline",
        "features": ["Three-night stay", "Heritage walk", "Beach day"],
        "departure_hubs": ["COK", "CCJ", "CNN", "TRV"],
        "visa_status": "not_required",
        "malayalam_guide_available": True,
        "kerala_food_available": False,
        "itinerary": [("Day 1", "Arrive in Goa and check in."), ("Day 2", "Explore Old Goa and Panaji."), ("Day 3", "Enjoy a flexible beach day."), ("Day 4", "Transfer for departure.")],
        "inclusions": ["Three nights in selected accommodation", "Airport transfers", "Old Goa heritage walk"],
        "exclusions": ["Flights", "Meals not listed", "Personal expenses"],
    },
    {
        "slug": "kashmir-valley-escape",
        "title": "Kashmir Valley Escape",
        "scope": "india",
        "days": 6,
        "nights": 5,
        "route": "Srinagar · Gulmarg · Pahalgam",
        "price_inr": 45999,
        "image": "/media/kashmir.jpeg",
        "alt": "Kashmir mountain valley",
        "features": ["Valley stays", "Srinagar sightseeing", "Scenic day trips"],
        "departure_hubs": ["COK", "TRV"],
        "visa_status": "not_required",
        "malayalam_guide_available": False,
        "kerala_food_available": False,
        "itinerary": [("Day 1", "Arrive in Srinagar and check in."), ("Day 2", "Explore Srinagar sights."), ("Day 3", "Take a day trip towards Gulmarg."), ("Day 4", "Travel to Pahalgam."), ("Day 5", "Enjoy a flexible valley day."), ("Day 6", "Return to Srinagar for departure.")],
        "inclusions": ["Five nights in selected accommodation", "Local transfers", "Listed sightseeing"],
        "exclusions": ["Flights", "Meals not listed", "Optional activities and personal expenses"],
    },
    {
        "slug": "himachal-mountain-retreat",
        "title": "Himachal Mountain Retreat",
        "scope": "india",
        "days": 5,
        "nights": 4,
        "route": "Shimla · Kullu · Manali",
        "price_inr": 32999,
        "image": "/media/kulumanali.jpeg",
        "alt": "Himachal mountain landscape",
        "features": ["Mountain-view stay", "Local sightseeing", "Scenic road transfers"],
        "departure_hubs": ["COK", "CCJ"],
        "visa_status": "not_required",
        "malayalam_guide_available": False,
        "kerala_food_available": False,
        "itinerary": [("Day 1", "Arrive and travel to Shimla."), ("Day 2", "Explore Shimla."), ("Day 3", "Travel towards Manali."), ("Day 4", "Enjoy a local sightseeing day."), ("Day 5", "Transfer for departure.")],
        "inclusions": ["Four nights in selected accommodation", "Local transfers", "Listed sightseeing"],
        "exclusions": ["Flights", "Meals not listed", "Personal expenses"],
    },
    {
        "slug": "rajasthan-royal-circuit",
        "title": "Rajasthan Royal Circuit",
        "scope": "india",
        "days": 7,
        "nights": 6,
        "route": "Jaipur · Jodhpur · Udaipur",
        "price_inr": 38999,
        "image": "/media/jaipur.jpeg",
        "alt": "Rajasthan palace architecture",
        "features": ["Heritage stays", "Fort and palace visits", "Intercity transfers"],
        "departure_hubs": ["COK", "CCJ", "CNN", "TRV"],
        "visa_status": "not_required",
        "malayalam_guide_available": False,
        "kerala_food_available": False,
        "itinerary": [("Day 1", "Arrive in Jaipur."), ("Day 2", "Explore Jaipur forts and palaces."), ("Day 3", "Travel to Jodhpur."), ("Day 4", "Explore Jodhpur."), ("Day 5", "Continue to Udaipur."), ("Day 6", "Enjoy a lake and heritage day."), ("Day 7", "Transfer for departure.")],
        "inclusions": ["Six nights in selected accommodation", "Intercity transfers", "Listed sightseeing"],
        "exclusions": ["Flights", "Meals not listed", "Personal expenses"],
    },
    {
        "slug": "dubai-city-desert",
        "title": "Dubai City & Desert",
        "scope": "international",
        "days": 5,
        "nights": 4,
        "route": "Dubai city · desert safari · marina",
        "price_inr": 57999,
        "image": "/media/dubai.jpeg",
        "alt": "Dubai skyline",
        "features": ["City sightseeing", "Desert safari", "Visa assistance"],
        "departure_hubs": ["COK", "TRV"],
        "visa_status": "visa_assisted",
        "malayalam_guide_available": False,
        "kerala_food_available": False,
        "itinerary": [("Day 1", "Arrive in Dubai and transfer to your hotel."), ("Day 2", "Explore central Dubai sights."), ("Day 3", "Join a desert safari."), ("Day 4", "Enjoy a flexible city and marina day."), ("Day 5", "Transfer to the airport.")],
        "inclusions": ["Four nights in selected accommodation", "Airport transfers", "Listed sightseeing and desert safari"],
        "exclusions": ["International flights", "Visa fees", "Meals not listed and personal expenses"],
    },
]


def add_sample_packages(apps, schema_editor):
    TravelPackage = apps.get_model("api", "TravelPackage")
    DepartureHub = apps.get_model("api", "DepartureHub")
    for item in PACKAGES:
        data = {key: value for key, value in item.items() if key != "departure_hubs"}
        package, _ = TravelPackage.objects.get_or_create(slug=item["slug"], defaults=data)
        package.departure_hubs.set(DepartureHub.objects.filter(code__in=item["departure_hubs"]))


def remove_sample_packages(apps, schema_editor):
    TravelPackage = apps.get_model("api", "TravelPackage")
    TravelPackage.objects.filter(slug__in=[item["slug"] for item in PACKAGES]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0005_travelpackage_exclusions_travelpackage_inclusions_and_more"),
    ]

    operations = [
        migrations.RunPython(add_sample_packages, remove_sample_packages),
    ]
