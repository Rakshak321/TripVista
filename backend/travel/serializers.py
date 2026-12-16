from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from rest_framework import serializers

from .models import Traveler


def public_user(user):
    return {
        "id": user.email,
        "name": user.get_full_name() or user.email.split("@")[0],
        "phone": user.phone,
        "admin": user.is_staff,
        "email": user.email,
    }


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=80, trim_whitespace=True)
    contact = serializers.EmailField()
    phone = serializers.CharField(max_length=32, allow_blank=False)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_contact(self, value):
        normalized = value.strip().lower()
        try:
            validate_email(normalized)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages) from error
        if Traveler.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account already uses this email.")
        return normalized

    def validate_phone(self, value):
        phone = value.strip()
        if not phone.isdigit() or len(phone) != 10:
            raise serializers.ValidationError("Enter a 10-digit mobile number.")
        if Traveler.objects.filter(phone=phone).exists():
            raise serializers.ValidationError(
                "An account already uses this mobile number."
            )
        return phone

    def create(self, validated_data):
        name = validated_data["name"].strip()
        parts = name.split(maxsplit=1)
        return Traveler.objects.create_user(
            email=validated_data["contact"],
            password=validated_data["password"],
            first_name=parts[0],
            last_name=parts[1] if len(parts) > 1 else "",
            phone=validated_data["phone"],
        )


class LoginSerializer(serializers.Serializer):
    contact = serializers.CharField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class PasswordResetSerializer(serializers.Serializer):
    contact = serializers.CharField(max_length=254, trim_whitespace=True)
    code = serializers.CharField(max_length=128, trim_whitespace=True)
    password = serializers.CharField(
        max_length=128, write_only=True, trim_whitespace=False
    )

    def validate_contact(self, value):
        contact = value.strip()
        if "@" in contact:
            try:
                validate_email(contact)
            except DjangoValidationError as error:
                raise serializers.ValidationError(error.messages) from error
            return contact.lower()
        if not contact.isdigit() or len(contact) != 10:
            raise serializers.ValidationError(
                "Enter the account email or 10-digit mobile number."
            )
        return contact


class ProfileSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=80, required=False, trim_whitespace=True)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True)

    def validate_phone(self, value):
        phone = value.strip()
        if phone and (not phone.isdigit() or len(phone) != 10):
            raise serializers.ValidationError("Enter a 10-digit mobile number.")
        if phone:
            user = self.context["request"].user
            if Traveler.objects.filter(phone=phone).exclude(pk=user.pk).exists():
                raise serializers.ValidationError(
                    "An account already uses this mobile number."
                )
        return phone
