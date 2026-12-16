from django.contrib import admin
from django.contrib.auth.forms import UserChangeForm, UserCreationForm
from django.contrib.auth.admin import UserAdmin

from .models import (
    AccountState,
    AdminEntry,
    Booking,
    CatalogItem,
    ContactQuery,
    PropertyListing,
    Traveler,
)


class TravelerCreationForm(UserCreationForm):
    class Meta:
        model = Traveler
        fields = ("email",)


class TravelerChangeForm(UserChangeForm):
    class Meta:
        model = Traveler
        fields = "__all__"


@admin.register(Traveler)
class TravelerAdmin(UserAdmin):
    form = TravelerChangeForm
    add_form = TravelerCreationForm
    ordering = ("email",)
    list_display = ("email", "first_name", "last_name", "is_staff", "is_active")
    search_fields = ("email", "first_name", "last_name", "phone")
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal info", {"fields": ("first_name", "last_name", "phone")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "password1", "password2", "is_staff", "is_superuser"),
            },
        ),
    )
    filter_horizontal = ("groups", "user_permissions")


admin.site.register([AccountState, AdminEntry, Booking, CatalogItem, ContactQuery, PropertyListing])
