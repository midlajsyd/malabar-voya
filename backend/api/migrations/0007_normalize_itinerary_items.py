from django.db import migrations


def normalize_itineraries(apps, schema_editor):
    TravelPackage = apps.get_model("api", "TravelPackage")
    for package in TravelPackage.objects.all().iterator():
        normalized = []
        for item in package.itinerary or []:
            if isinstance(item, (list, tuple)) and len(item) >= 2:
                normalized.append({"day": item[0], "description": item[1]})
            elif isinstance(item, dict):
                normalized.append(item)
        package.itinerary = normalized
        package.save(update_fields=["itinerary"])


def restore_pair_itineraries(apps, schema_editor):
    TravelPackage = apps.get_model("api", "TravelPackage")
    for package in TravelPackage.objects.all().iterator():
        package.itinerary = [
            [item.get("day", ""), item.get("description", "")]
            if isinstance(item, dict) else item
            for item in package.itinerary or []
        ]
        package.save(update_fields=["itinerary"])


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0006_add_sample_packages"),
    ]

    operations = [
        migrations.RunPython(normalize_itineraries, restore_pair_itineraries),
    ]
