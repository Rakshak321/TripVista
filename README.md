# TripVista

TripVista is a travel booking simulator with a React/Vite frontend and a Django REST API.

## Frontend

From `TripVista`, install dependencies and start the development server:

```powershell
cd TripVista
npm ci
npm run dev
```

See [TripVista/README.md](TripVista/README.md) for frontend features, tests, and configuration.

## Backend

From `backend`, create and activate a virtual environment, install dependencies, and start Django:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_catalog
python manage.py runserver
```

See [backend/README.md](backend/README.md) for API details and configuration.
