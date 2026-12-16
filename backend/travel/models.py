from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.db import models


class TravelerManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        user = self.model(email=self.normalize_email(email).lower(), **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        if not extra_fields["is_staff"] or not extra_fields["is_superuser"]:
            raise ValueError("A superuser must have staff and superuser status.")
        return self.create_user(email, password, **extra_fields)


class Traveler(AbstractUser):
    username = None
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=32, blank=True)
    recovery_code_hash = models.CharField(max_length=128, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = TravelerManager()


class CatalogItem(models.Model):
    table = models.CharField(max_length=80, db_index=True)
    position = models.PositiveIntegerField(default=0)
    data = models.JSONField(default=dict)

    class Meta:
        ordering = ["position", "id"]


class AccountState(models.Model):
    user = models.OneToOneField(Traveler, on_delete=models.CASCADE)
    data = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)


class Booking(models.Model):
    owner = models.ForeignKey(Traveler, on_delete=models.CASCADE, related_name="bookings")
    reference = models.CharField(max_length=40, unique=True)
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class PropertyListing(models.Model):
    owner = models.ForeignKey(
        Traveler, on_delete=models.CASCADE, related_name="property_listings"
    )
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class ContactQuery(models.Model):
    owner = models.ForeignKey(Traveler, on_delete=models.CASCADE)
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class AdminEntry(models.Model):
    table = models.CharField(max_length=80, db_index=True)
    position = models.PositiveIntegerField(default=0)
    data = models.JSONField(default=dict)

    class Meta:
        ordering = ["position", "id"]
