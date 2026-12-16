from django.urls import path

from . import views

urlpatterns = [
    path("", views.api_root, name="api_root"),
    path("health/", views.health, name="health"),
    path("auth/register/", views.register, name="register"),
    path("auth/login/", views.login, name="login"),
    path("auth/password-reset/", views.reset_password, name="password_reset"),
    path("auth/me/", views.profile, name="profile"),
    path("auth/profile/", views.update_profile, name="update_profile"),
    path("account/state/", views.account_state, name="account_state"),
    path("bookings/", views.bookings, name="bookings"),
    path("bookings/<str:reference>/", views.booking_detail, name="booking_detail"),
    path("properties/", views.properties, name="properties"),
    path("contact/", views.submit_contact_query, name="contact"),
    path("catalog/", views.catalog, name="catalog"),
    path("admin/tables/", views.admin_tables, name="admin_tables"),
    path("admin/tables/<str:table>/", views.admin_table, name="admin_table"),
]
