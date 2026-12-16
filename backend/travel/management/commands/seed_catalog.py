import json
import math
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from travel.models import CatalogItem

BASE_PRICES = [3899, 3200, 4500, 12999, 950, 650, 1800, 799]
PRICE_STEPS = [550, 850, 700, 3400, 300, 150, 700, 200]


class Command(BaseCommand):
    help = "Seed the illustrative public catalogue from the frontend data.json."

    def add_arguments(self, parser):
        parser.add_argument(
            "--source",
            default=str(Path(__file__).resolve().parents[4] / "TripVista" / "data.json"),
            help="Path to the frontend data.json file.",
        )
        parser.add_argument(
            "--replace",
            action="store_true",
            help="Replace existing catalogue rows instead of preserving admin edits.",
        )

    def handle(self, *args, **options):
        source = Path(options["source"])
        if not source.is_file():
            raise CommandError(f"Catalogue source file not found: {source}")
        try:
            data = json.loads(source.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise CommandError(f"Could not read catalogue source: {error}") from error
        if not isinstance(data, dict):
            raise CommandError("Catalogue source must contain a JSON object.")

        tables = {}
        cities = []
        source_cities = data.get("cities", [])
        if not isinstance(source_cities, list):
            raise CommandError("Catalogue cities must be a list.")
        for index, city in enumerate(source_cities):
            if not isinstance(city, str):
                raise CommandError(f"Catalogue city {index + 1} must be a string.")
            parts = city.split()
            if len(parts) != 5:
                raise CommandError(
                    f"Catalogue city {index + 1} must contain name, code, image, "
                    "latitude and longitude."
                )
            name, code, image, latitude, longitude = parts
            try:
                image_id = int(image)
                latitude_value = float(latitude)
                longitude_value = float(longitude)
            except ValueError as error:
                raise CommandError(
                    f"Catalogue city {index + 1} has invalid numeric values."
                ) from error
            if (
                image_id < 1
                or not math.isfinite(latitude_value)
                or not math.isfinite(longitude_value)
                or not -90 <= latitude_value <= 90
                or not -180 <= longitude_value <= 180
            ):
                raise CommandError(
                    f"Catalogue city {index + 1} has values outside the allowed range."
                )
            cities.append(
                {
                    "name": name,
                    "code": code,
                    "img": image_id,
                    "lat": latitude_value,
                    "lng": longitude_value,
                }
            )
        tables["Destinations"] = cities
        inventories = data.get("inventory", [])
        if not isinstance(inventories, list) or len(inventories) > len(BASE_PRICES):
            raise CommandError("Catalogue inventory must be a list of supported tables.")
        for index, names in enumerate(inventories):
            if not isinstance(names, list) or any(
                not isinstance(name, str) or not name.strip() for name in names
            ):
                raise CommandError(
                    f"Catalogue inventory table {index + 1} must contain item names."
                )
            tables[
                [
                    "Flights",
                    "Hotels",
                    "Villas & Homestays",
                    "Holiday Packages",
                    "Trains",
                    "Buses",
                    "Cabs",
                    "Tours & Activities",
                ][index]
            ] = [
                {
                    "name": name,
                    "price": BASE_PRICES[index] + position * PRICE_STEPS[index],
                }
                for position, name in enumerate(names)
            ]
        tables["Coupons"] = [
            {"name": "TRAVEL10", "value": "10%"},
            {"name": "WELCOME500", "value": "500"},
            {"name": "SUMMER15", "value": "15%"},
        ]
        for key in ("reviews", "blogs"):
            rows = data.get(key, [])
            if not isinstance(rows, list) or any(
                not isinstance(row, dict) for row in rows
            ):
                raise CommandError(f"Catalogue {key} must be a list of objects.")
            tables[key.title()] = rows

        existing = CatalogItem.objects.exists()
        if existing and not options["replace"]:
            self.stdout.write(self.style.WARNING("Catalogue exists; left unchanged."))
            return
        with transaction.atomic():
            CatalogItem.objects.all().delete()
            CatalogItem.objects.bulk_create(
                [
                    CatalogItem(table=table, position=index, data=row)
                    for table, rows in tables.items()
                    for index, row in enumerate(rows)
                ]
            )
        self.stdout.write(self.style.SUCCESS("Illustrative catalogue seeded."))
