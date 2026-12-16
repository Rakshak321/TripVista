# TripVista backend

Django REST Framework API for the React frontend. The backend is a sibling of the frontend directory, not part of the frontend source tree.

## Local setup

From this directory in PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_catalog
python manage.py createsuperuser
python manage.py runserver
```

Set a private `DJANGO_SECRET_KEY` in `.env` before exposing the API beyond local development. The example uses SQLite. Set `DJANGO_CORS_ALLOWED_ORIGINS` to the exact frontend origins you use.

Set `VITE_API_URL=http://127.0.0.1:8000/api` in the frontend `.env` to enable API mode, then restart Vite. Without it, the existing browser-only simulator remains available. Add the same API URL to the frontend `.env.example` only as a commented example; never commit secrets.

## API areas

- `GET /api/` lists the available API routes; `GET /api/health/` checks service health
- JWT registration, login, refresh, profile, and recovery-code password reset
- Public catalogue, initialized by `seed_catalog` from the frontend's illustrative `data.json`
- Per-account cart, wishlist, recent searches, settings, reviews, and itinerary state
- Authenticated bookings, property listings, and support requests
- Staff-only admin table reads and writes; Django superusers/staff accounts grant admin access

Registration returns a recovery code once. Keep it private; a successful password reset consumes the code and invalidates access tokens issued with the previous password.

Inventory, prices, weather and travel routes remain illustrative. Checkout records a simulated booking only; no payment is processed. Google/Firebase sign-in remains available in local-only mode and is not used for backend accounts.

Property images are client-resized JPEG data URLs and stored with the listing in SQLite for this local demo. For production, move images to managed object storage and configure HTTPS, secrets, database, email, and stricter request limits.

Run the backend tests from this directory with `python manage.py test travel`.
