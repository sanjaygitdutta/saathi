from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SAATHI_ENV = os.getenv("SAATHI_ENV", "development").strip().lower()
IS_PRODUCTION = SAATHI_ENV == "production"
# Safety & legal guard: synthetic demo risk clusters are NEVER seeded in production unless explicitly enabled
_demo_seed_env = os.getenv("SAATHI_ALLOW_DEMO_SEED", "").strip().lower()
ALLOW_DEMO_SEED = (_demo_seed_env in ("1", "true", "yes")) if _demo_seed_env else (not IS_PRODUCTION)

DB_PATH = Path(os.getenv("SAATHI_DB_PATH", str(BASE_DIR / "data" / "saathi.db")))
if not DB_PATH.is_absolute():
    DB_PATH = (BASE_DIR / DB_PATH).resolve()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
# Primary true pedestrian OSRM server (OpenStreetMap Germany routed-foot)
OSRM_FOOT_BASE_URL = os.getenv("OSRM_FOOT_BASE_URL", "https://routing.openstreetmap.de/routed-foot").rstrip("/")
# Backup public OSRM server
OSRM_BASE_URL = os.getenv("OSRM_BASE_URL", "https://router.project-osrm.org").rstrip("/")
# Fast free OSM autocomplete (Photon) + Nominatim fallback
PHOTON_BASE_URL = os.getenv("PHOTON_BASE_URL", "https://photon.komoot.io").rstrip("/")
NOMINATIM_BASE_URL = os.getenv("NOMINATIM_BASE_URL", "https://nominatim.openstreetmap.org").rstrip("/")
OVERPASS_BASE_URL = os.getenv("OVERPASS_BASE_URL", "https://overpass-api.de/api/interpreter").rstrip("/")

_capacitor_origins = [
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
]

_env_origins = os.getenv("CORS_ORIGINS", "").strip()
if _env_origins:
    CORS_ORIGINS = list(dict.fromkeys([o.strip() for o in _env_origins.split(",") if o.strip()] + _capacitor_origins))
else:
    CORS_ORIGINS = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        *_capacitor_origins,
    ]
