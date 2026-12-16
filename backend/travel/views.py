import secrets
from collections.abc import Mapping

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.hashers import check_password, make_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.reverse import reverse
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    AccountState,
    AdminEntry,
    Booking,
    CatalogItem,
    ContactQuery,
    PropertyListing,
)
from .serializers import (
    LoginSerializer,
    PasswordResetSerializer,
    ProfileSerializer,
    RegisterSerializer,
    public_user,
)

User = get_user_model()
STATE_FIELDS = {
    "cart",
    "wish",
    "recent",
    "coupon",
    "prefs",
    "myReviews",
    "itinerary",
}
CATALOG_TABLES = {
    "Flights",
    "Hotels",
    "Villas & Homestays",
    "Holiday Packages",
    "Trains",
    "Buses",
    "Cabs",
    "Tours & Activities",
    "Destinations",
    "Coupons",
    "Reviews",
    "Blogs",
}
ADMIN_TABLES = CATALOG_TABLES | {
    "Bookings",
    "Users",
    "Contact Queries",
    "Reports",
    "Settings",
}


def token_response(user, recovery_code=None):
    refresh = RefreshToken.for_user(user)
    body = {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": public_user(user),
    }
    if recovery_code:
        body["recoveryCode"] = recovery_code
    return body


def apply_profile_update(user, validated_data):
    update_fields = []
    if "name" in validated_data:
        parts = validated_data["name"].split(maxsplit=1)
        user.first_name = parts[0]
        user.last_name = parts[1] if len(parts) > 1 else ""
        update_fields.extend(("first_name", "last_name"))
    if "phone" in validated_data:
        user.phone = validated_data["phone"]
        update_fields.append("phone")
    if update_fields:
        user.save(update_fields=update_fields)


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok"})


@api_view(["GET"])
@permission_classes([AllowAny])
def api_root(request):
    return Response(
        {
            "health": reverse("health", request=request),
            "auth": {
                "register": reverse("register", request=request),
                "login": reverse("login", request=request),
                "password_reset": reverse("password_reset", request=request),
                "profile": reverse("profile", request=request),
                "token_refresh": reverse("token_refresh", request=request),
            },
            "account_state": reverse("account_state", request=request),
            "bookings": reverse("bookings", request=request),
            "properties": reverse("properties", request=request),
            "contact": reverse("contact", request=request),
            "catalog": reverse("catalog", request=request),
            "admin_tables": reverse("admin_tables", request=request),
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    recovery_code = secrets.token_urlsafe(24)
    with transaction.atomic():
        user = serializer.save()
        user.recovery_code_hash = make_password(recovery_code)
        user.save(update_fields=["recovery_code_hash"])
        AccountState.objects.create(user=user)
    return Response(
        token_response(user, recovery_code),
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    contact = serializer.validated_data["contact"].strip()
    user = None
    if "@" in contact:
        user = authenticate(
            request,
            email=contact.lower(),
            password=serializer.validated_data["password"],
        )
    else:
        candidate = User.objects.filter(phone=contact).first()
        if candidate:
            user = authenticate(
                request,
                email=candidate.email,
                password=serializer.validated_data["password"],
            )
    if not user:
        return Response(
            {"detail": "Incorrect email, mobile number or password."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(token_response(user))


@api_view(["POST"])
@permission_classes([AllowAny])
def reset_password(request):
    serializer = PasswordResetSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    contact = serializer.validated_data["contact"]
    code = serializer.validated_data["code"]
    password = serializer.validated_data["password"]
    with transaction.atomic():
        users = User.objects.select_for_update()
        user = (
            users.filter(email__iexact=contact).first()
            if "@" in contact
            else users.filter(phone=contact).first()
        )
        if not user or not user.recovery_code_hash or not check_password(
            code, user.recovery_code_hash
        ):
            return Response(
                {"detail": "Check your account details and recovery code."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            from django.contrib.auth.password_validation import validate_password

            validate_password(password, user)
        except DjangoValidationError as error:
            raise ValidationError({"password": list(error.messages)}) from error
        user.set_password(password)
        user.recovery_code_hash = ""
        user.save(update_fields=["password", "recovery_code_hash"])
    return Response({"detail": "Password updated."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def profile(request):
    return Response(public_user(request.user))


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_profile(request):
    serializer = ProfileSerializer(
        data=request.data,
        partial=True,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)
    apply_profile_update(request.user, serializer.validated_data)
    return Response(public_user(request.user))


@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
def account_state(request):
    if request.method == "GET":
        state, _ = AccountState.objects.get_or_create(user=request.user)
        return Response(state.data)
    if not isinstance(request.data, Mapping):
        raise ValidationError("Expected an object containing account state.")
    incoming = {key: value for key, value in request.data.items() if key in STATE_FIELDS}
    for key in ("cart", "wish", "recent", "myReviews"):
        if key in incoming and not isinstance(incoming[key], list):
            raise ValidationError({key: "Expected a list."})
    if "itinerary" in incoming and not isinstance(incoming["itinerary"], dict):
        raise ValidationError({"itinerary": "Expected an object."})
    if "coupon" in incoming and not isinstance(incoming["coupon"], str):
        raise ValidationError({"coupon": "Expected a string."})
    if "prefs" in incoming and not isinstance(incoming["prefs"], bool):
        raise ValidationError({"prefs": "Expected a boolean."})
    profile_serializer = None
    profile_data = request.data.get("user")
    if profile_data is not None:
        if not isinstance(profile_data, Mapping):
            raise ValidationError({"user": "Expected a profile object."})
        profile_serializer = ProfileSerializer(
            data=profile_data,
            partial=True,
            context={"request": request},
        )
        profile_serializer.is_valid(raise_exception=True)
    with transaction.atomic():
        state, _ = AccountState.objects.get_or_create(user=request.user)
        if profile_serializer:
            apply_profile_update(request.user, profile_serializer.validated_data)
        state.data = {**state.data, **incoming}
        state.save(update_fields=["data", "updated_at"])
    return Response(state.data)


def booking_payload(booking):
    return {**booking.data, "id": booking.reference, "owner": booking.owner.email}


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def bookings(request):
    if request.method == "GET":
        rows = Booking.objects.all() if request.user.is_staff else Booking.objects.filter(
            owner=request.user
        )
        return Response([booking_payload(row) for row in rows.order_by("-created_at")])

    data = request.data
    if not isinstance(data, Mapping):
        raise ValidationError("Expected a booking object.")
    reference = str(data.get("id", "")).strip()
    if not reference or len(reference) > 40:
        raise ValidationError({"id": "A valid booking reference is required."})
    if data.get("status") != "Confirmed":
        raise ValidationError({"status": "New demo bookings must be Confirmed."})
    if not isinstance(data.get("items"), list) or not data["items"]:
        raise ValidationError({"items": "A booking must contain at least one item."})
    booking = Booking.objects.create(
        owner=request.user,
        reference=reference,
        data={key: value for key, value in data.items() if key not in {"id", "owner"}},
    )
    return Response(booking_payload(booking), status=status.HTTP_201_CREATED)


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def booking_detail(request, reference):
    booking = get_object_or_404(Booking, reference=reference)
    if booking.owner_id != request.user.id and not request.user.is_staff:
        raise PermissionDenied("You cannot update this booking.")
    new_status = request.data.get("status")
    if new_status not in {"Confirmed", "Cancelled"}:
        raise ValidationError({"status": "Unsupported booking status."})
    booking.data = {**booking.data, "status": new_status}
    booking.save(update_fields=["data", "updated_at"])
    return Response(booking_payload(booking))


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def properties(request):
    if request.method == "GET":
        return Response(
            [
                {**listing.data, "id": listing.id, "created": listing.created_at.isoformat()}
                for listing in PropertyListing.objects.filter(owner=request.user).order_by(
                    "-created_at"
                )
            ]
        )
    data = request.data
    if not isinstance(data, Mapping):
        raise ValidationError("Expected a property listing object.")
    required = (
        "ownerName",
        "phone",
        "email",
        "title",
        "type",
        "address",
        "price",
        "bedrooms",
        "bathrooms",
        "area",
        "description",
        "photos",
        "amenities",
    )
    if any(field not in data for field in required):
        raise ValidationError("Complete all required property fields.")
    photos = data["photos"]
    if not isinstance(photos, list) or not 1 <= len(photos) <= 6:
        raise ValidationError({"photos": "Provide between one and six photos."})
    if any(
        not isinstance(photo, str)
        or not photo.startswith("data:image/jpeg;base64,")
        or len(photo) > 5_000_000
        for photo in photos
    ):
        raise ValidationError({"photos": "Photos must be resized JPEG images."})
    if sum(map(len, photos)) > 20_000_000:
        raise ValidationError({"photos": "The combined photo upload is too large."})
    try:
        price = int(data["price"])
        bedrooms = int(data["bedrooms"])
        bathrooms = int(data["bathrooms"])
        area = int(data["area"])
    except (TypeError, ValueError) as error:
        raise ValidationError("Property measurements must be whole numbers.") from error
    if (
        price < 1
        or bedrooms < 0
        or bathrooms < 1
        or area < 1
        or any(isinstance(data[field], bool) for field in ("price", "bedrooms", "bathrooms", "area"))
    ):
        raise ValidationError("Property measurements are outside the allowed range.")
    listing = PropertyListing.objects.create(
        owner=request.user,
        data={**data, "price": price, "bedrooms": bedrooms, "bathrooms": bathrooms, "area": area},
    )
    return Response(
        {**listing.data, "id": listing.id, "created": listing.created_at.isoformat()},
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def submit_contact_query(request):
    subject = str(request.data.get("name", "")).strip()
    text = str(request.data.get("text", "")).strip()
    if not subject or not text or len(subject) > 200 or len(text) > 5000:
        raise ValidationError("Provide a subject and support message.")
    record = ContactQuery.objects.create(
        owner=request.user, data={"name": subject, "text": text}
    )
    return Response(record.data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([AllowAny])
def catalog(request):
    result = {table: [] for table in CATALOG_TABLES}
    for row in CatalogItem.objects.all():
        result.setdefault(row.table, []).append(row.data)
    return Response(result)


def admin_table_rows(table):
    if table in CATALOG_TABLES:
        return [row.data for row in CatalogItem.objects.filter(table=table)]
    if table == "Bookings":
        return [
            booking_payload(row)
            for row in Booking.objects.select_related("owner").order_by("-created_at")
        ]
    if table == "Users":
        return [
            {
                "id": user.email,
                "name": user.get_full_name() or user.email.split("@")[0],
                "created": user.date_joined.isoformat(),
            }
            for user in User.objects.order_by("date_joined")
        ]
    if table == "Contact Queries":
        return [
            {
                **row.data,
                "id": row.pk,
                "owner": row.owner.email,
            }
            for row in ContactQuery.objects.select_related("owner").order_by(
                "-created_at", "-pk"
            )
        ]
    return [row.data for row in AdminEntry.objects.filter(table=table)]


@api_view(["GET", "PUT"])
@permission_classes([IsAdminUser])
def admin_table(request, table):
    if table not in ADMIN_TABLES:
        raise NotFound("Unknown admin table.")
    if request.method == "GET":
        return Response(admin_table_rows(table))
    rows = request.data
    if not isinstance(rows, list) or any(not isinstance(row, Mapping) for row in rows):
        raise ValidationError("Expected an array of record objects.")
    with transaction.atomic():
        if table in CATALOG_TABLES:
            CatalogItem.objects.filter(table=table).delete()
            CatalogItem.objects.bulk_create(
                [
                    CatalogItem(table=table, position=index, data=dict(row))
                    for index, row in enumerate(rows)
                ]
            )
        elif table == "Bookings":
            existing = {row.reference: row for row in Booking.objects.all()}
            retained = set()
            for row in rows:
                reference = str(row.get("id", "")).strip()
                if not reference:
                    raise ValidationError({"id": "Every booking requires an ID."})
                record = existing.get(reference)
                if record:
                    if record.owner_id != request.user.id and not request.user.is_superuser:
                        owner_email = str(row.get("owner", record.owner.email)).lower()
                        owner = User.objects.filter(email__iexact=owner_email).first()
                        if not owner:
                            raise ValidationError({"owner": "Unknown booking owner."})
                        record.owner = owner
                    record.data = {key: value for key, value in row.items() if key not in {"id", "owner"}}
                    record.save()
                else:
                    owner_email = str(row.get("owner", request.user.email)).lower()
                    owner = User.objects.filter(email__iexact=owner_email).first()
                    if not owner:
                        owner = request.user
                    Booking.objects.create(
                        owner=owner,
                        reference=reference,
                        data={key: value for key, value in row.items() if key not in {"id", "owner"}},
                    )
                retained.add(reference)
            Booking.objects.exclude(reference__in=retained).delete()
        elif table == "Users":
            for row in rows:
                email = str(row.get("id", "")).strip().lower()
                name = str(row.get("name", "")).strip()
                user = User.objects.filter(email__iexact=email).first()
                if user and name:
                    parts = name.split(maxsplit=1)
                    user.first_name = parts[0]
                    user.last_name = parts[1] if len(parts) > 1 else ""
                    user.save(update_fields=["first_name", "last_name"])
        elif table == "Contact Queries":
            existing = {
                row.pk: row
                for row in ContactQuery.objects.select_related("owner").all()
            }
            retained = set()
            for row in rows:
                record_id = row.get("id")
                if isinstance(record_id, str) and record_id.isdigit():
                    record_id = int(record_id)
                if record_id is not None and (
                    not isinstance(record_id, int) or isinstance(record_id, bool)
                ):
                    raise ValidationError({"id": "A valid query ID is required."})
                record = existing.get(record_id) if record_id is not None else None
                if record_id is not None and record is None:
                    raise ValidationError({"id": "Unknown support query."})

                name = row.get("name")
                text = row.get("text")
                if (
                    not isinstance(name, str)
                    or not name.strip()
                    or len(name.strip()) > 200
                    or not isinstance(text, str)
                    or not text.strip()
                    or len(text.strip()) > 5000
                ):
                    raise ValidationError(
                        "Each support query needs a subject and message."
                    )

                owner_email = str(
                    row.get(
                        "owner",
                        record.owner.email if record else request.user.email,
                    )
                ).strip()
                owner = User.objects.filter(email__iexact=owner_email).first()
                if not owner:
                    raise ValidationError({"owner": "Unknown query owner."})
                data = {"name": name.strip(), "text": text.strip()}
                if record:
                    record.owner = owner
                    record.data = data
                    record.save(update_fields=["owner", "data"])
                    retained.add(record.pk)
                else:
                    created = ContactQuery.objects.create(owner=owner, data=data)
                    retained.add(created.pk)
            ContactQuery.objects.exclude(pk__in=retained).delete()
        else:
            AdminEntry.objects.filter(table=table).delete()
            AdminEntry.objects.bulk_create(
                [
                    AdminEntry(table=table, position=index, data=dict(row))
                    for index, row in enumerate(rows)
                ]
            )
    return Response(admin_table_rows(table))


@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_tables(request):
    return Response({table: admin_table_rows(table) for table in sorted(ADMIN_TABLES)})
