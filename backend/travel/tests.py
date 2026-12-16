import io
import json
import tempfile
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from rest_framework.test import APITestCase

from .models import Booking, CatalogItem, ContactQuery, PropertyListing, Traveler


class TravelApiTests(APITestCase):
    def create_account(self, email="guest@example.com", phone="9876543210"):
        response = self.client.post(
            "/api/auth/register/",
            {
                "name": "Trip Guest",
                "contact": email,
                "phone": phone,
                "password": "TravelGuest!2046",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        return response

    def test_api_root_lists_available_endpoints(self):
        response = self.client.get("/api/")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(
            response.data["catalog"],
            "http://testserver/api/catalog/",
        )
        self.assertEqual(
            response.data["auth"]["token_refresh"],
            "http://testserver/api/auth/token/refresh/",
        )

    def test_registration_login_and_account_state_are_persisted(self):
        created = self.create_account()
        self.assertTrue(created.data["recoveryCode"])
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + created.data["access"]
        )
        saved = self.client.put(
            "/api/account/state/",
            {
                "cart": [{"id": "hotel-1"}],
                "wish": [],
                "prefs": False,
                "ignored": "not stored",
            },
            format="json",
        )
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.data["cart"], [{"id": "hotel-1"}])
        self.assertNotIn("ignored", saved.data)

        self.client.credentials()
        login = self.client.post(
            "/api/auth/login/",
            {"contact": "guest@example.com", "password": "TravelGuest!2046"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + login.data["access"]
        )
        loaded = self.client.get("/api/account/state/")
        self.assertEqual(loaded.data["cart"], [{"id": "hotel-1"}])

    def test_password_recovery_code_is_one_time_and_revokes_old_tokens(self):
        created = self.create_account()
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + created.data["access"]
        )
        code = created.data["recoveryCode"]
        contact = "guest@example.com"

        invalid = self.client.post(
            "/api/auth/password-reset/",
            {"contact": contact, "code": code, "password": "short"},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)
        self.assertTrue(Traveler.objects.get(email=contact).recovery_code_hash)

        reset = self.client.post(
            "/api/auth/password-reset/",
            {
                "contact": contact,
                "code": code,
                "password": "NewTravelPassword!2046",
            },
            format="json",
        )
        self.assertEqual(reset.status_code, 200, reset.data)
        self.assertEqual(Traveler.objects.get(email=contact).recovery_code_hash, "")

        self.client.credentials()
        reused = self.client.post(
            "/api/auth/password-reset/",
            {
                "contact": contact,
                "code": code,
                "password": "AnotherTravelPassword!2046",
            },
            format="json",
        )
        self.assertEqual(reused.status_code, 400)
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + created.data["access"]
        )
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

        self.client.credentials()
        login = self.client.post(
            "/api/auth/login/",
            {"contact": contact, "password": "NewTravelPassword!2046"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)

    def test_profile_phone_updates_are_validated_and_persisted(self):
        first = self.create_account()
        self.create_account("other@example.com", "9876543211")
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + first.data["access"]
        )

        duplicate = self.client.patch(
            "/api/auth/profile/",
            {"phone": "9876543211"},
            format="json",
        )
        self.assertEqual(duplicate.status_code, 400)

        saved = self.client.put(
            "/api/account/state/",
            {
                "user": {
                    "id": "guest@example.com",
                    "name": "Updated Guest",
                    "phone": "9876543212",
                }
            },
            format="json",
        )
        self.assertEqual(saved.status_code, 200, saved.data)
        profile = self.client.get("/api/auth/me/")
        self.assertEqual(profile.data["name"], "Updated Guest")
        self.assertEqual(profile.data["phone"], "9876543212")

    def test_booking_is_private_and_can_be_cancelled_by_its_owner(self):
        first = self.create_account()
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + first.data["access"]
        )
        booking = {
            "id": "TVABC12345",
            "name": "Goa stay",
            "status": "Confirmed",
            "total": 1200,
            "items": [{"id": "stay-1"}],
        }
        created = self.client.post("/api/bookings/", booking, format="json")
        self.assertEqual(created.status_code, 201, created.data)

        second = self.create_account("other@example.com", "9876543211")
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + second.data["access"]
        )
        self.assertEqual(self.client.get("/api/bookings/").data, [])
        denied = self.client.patch(
            "/api/bookings/TVABC12345/",
            {"status": "Cancelled"},
            format="json",
        )
        self.assertEqual(denied.status_code, 403)

        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + first.data["access"]
        )
        cancelled = self.client.patch(
            "/api/bookings/TVABC12345/",
            {"status": "Cancelled"},
            format="json",
        )
        self.assertEqual(cancelled.data["status"], "Cancelled")
        self.assertEqual(Booking.objects.count(), 1)

    def test_property_listings_are_private_and_contact_queries_keep_ownership(self):
        first = self.create_account()
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + first.data["access"]
        )
        listing = {
            "ownerName": "Trip Guest",
            "phone": "+919876543210",
            "email": "guest@example.com",
            "title": "Sea View Cottage",
            "type": "Cottage",
            "address": "Goa, India",
            "price": 5000,
            "bedrooms": 2,
            "bathrooms": 1,
            "area": 900,
            "description": "A quiet place by the sea.",
            "photos": ["data:image/jpeg;base64,/9j/2Q=="],
            "amenities": ["Wi-Fi"],
        }
        created_listing = self.client.post(
            "/api/properties/", listing, format="json"
        )
        self.assertEqual(created_listing.status_code, 201, created_listing.data)
        self.assertEqual(PropertyListing.objects.count(), 1)
        self.assertEqual(
            self.client.get("/api/properties/").data[0]["title"], listing["title"]
        )

        contact = self.client.post(
            "/api/contact/",
            {"name": "Booking help", "text": "Please check my reservation."},
            format="json",
        )
        self.assertEqual(contact.status_code, 201, contact.data)
        self.assertEqual(ContactQuery.objects.get().owner.email, "guest@example.com")

        second = self.create_account("other@example.com", "9876543211")
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + second.data["access"]
        )
        self.assertEqual(self.client.get("/api/properties/").data, [])

        staff = Traveler.objects.create_superuser(
            email="admin@example.com",
            password="AdminTravel!2046",
        )
        from rest_framework_simplejwt.tokens import RefreshToken

        token = str(RefreshToken.for_user(staff).access_token)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + token)
        queries = self.client.get("/api/admin/tables/Contact%20Queries/")
        self.assertEqual(queries.status_code, 200, queries.data)
        self.assertEqual(queries.data[0]["owner"], "guest@example.com")

        saved = self.client.put(
            "/api/admin/tables/Contact%20Queries/",
            [{**queries.data[0], "text": "Updated support request."}],
            format="json",
        )
        self.assertEqual(saved.status_code, 200, saved.data)
        record = ContactQuery.objects.get()
        self.assertEqual(record.owner.email, "guest@example.com")
        self.assertEqual(record.data["text"], "Updated support request.")

    def test_public_catalogue_and_unknown_admin_tables(self):
        CatalogItem.objects.create(
            table="Flights",
            position=0,
            data={"name": "Example Air", "price": 2500},
        )
        catalog = self.client.get("/api/catalog/")
        self.assertEqual(catalog.status_code, 200)
        self.assertEqual(catalog.data["Flights"][0]["name"], "Example Air")

        staff = Traveler.objects.create_superuser(
            email="admin@example.com",
            password="AdminTravel!2046",
        )
        from rest_framework_simplejwt.tokens import RefreshToken

        token = str(RefreshToken.for_user(staff).access_token)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + token)
        unknown = self.client.put(
            "/api/admin/tables/Unrecognized/",
            [{"unexpected": "record"}],
            format="json",
        )
        self.assertEqual(unknown.status_code, 404)

    def test_seed_catalog_validates_sources_and_preserves_admin_edits(self):
        source_data = {
            "cities": ["Goa GOI 6 15.49 73.82"],
            "inventory": [["IndiGo"]],
            "reviews": [],
            "blogs": [],
        }
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "data.json"
            source.write_text(json.dumps(source_data), encoding="utf-8")
            output = io.StringIO()
            call_command("seed_catalog", source=str(source), stdout=output)
            self.assertEqual(
                CatalogItem.objects.get(table="Flights").data["name"], "IndiGo"
            )

            source_data["cities"] = ["Manali KUU 1 32.24 77.19"]
            source_data["inventory"] = [["Air India"]]
            source.write_text(json.dumps(source_data), encoding="utf-8")
            call_command("seed_catalog", source=str(source), stdout=io.StringIO())
            self.assertEqual(
                CatalogItem.objects.get(table="Flights").data["name"], "IndiGo"
            )
            call_command(
                "seed_catalog",
                source=str(source),
                replace=True,
                stdout=io.StringIO(),
            )
            self.assertEqual(
                CatalogItem.objects.get(table="Flights").data["name"], "Air India"
            )

            source_data["cities"] = ["Malformed city"]
            source.write_text(json.dumps(source_data), encoding="utf-8")
            with self.assertRaises(CommandError):
                call_command("seed_catalog", source=str(source), stdout=io.StringIO())

    def test_staff_is_required_for_admin_catalogue_edits(self):
        account = self.create_account()
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer " + account.data["access"]
        )
        denied = self.client.put(
            "/api/admin/tables/Flights/",
            [{"name": "Edited Airline", "price": 1000}],
            format="json",
        )
        self.assertEqual(denied.status_code, 403)

        staff = Traveler.objects.create_superuser(
            email="admin@example.com",
            password="AdminTravel!2046",
        )
        from rest_framework_simplejwt.tokens import RefreshToken

        token = str(RefreshToken.for_user(staff).access_token)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + token)
        saved = self.client.put(
            "/api/admin/tables/Flights/",
            [{"name": "Edited Airline", "price": 1000}],
            format="json",
        )
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.data[0]["name"], "Edited Airline")
