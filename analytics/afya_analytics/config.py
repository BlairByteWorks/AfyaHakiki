"""Configuration loaded from .env."""
import os

from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "")
PORT = int(os.getenv("PORT", "5001"))
ANALYTICS_KEY = os.getenv("ANALYTICS_KEY", "")

# Table 4.5 initial pilot values, used when the settings collection has none.
DEFAULT_THRESHOLDS = {"dMinKm": 5, "vMaxKmh": 200, "radiusKm": 2, "maxSites": 3, "windowMin": 60}


def check():
    if not MONGODB_URI:
        raise SystemExit("MONGODB_URI is not set. Copy .env.example to .env and add your connection string.")
    if not ANALYTICS_KEY or ANALYTICS_KEY == "change-me" or len(ANALYTICS_KEY) < 16:
        raise SystemExit("ANALYTICS_KEY must be a random value of at least 16 characters (see .env.example).")
