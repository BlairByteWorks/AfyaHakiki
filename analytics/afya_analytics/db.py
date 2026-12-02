"""MongoDB connection (same database as the Node API)."""
from pymongo import MongoClient

from . import config

_client = None


def get_db():
    """Returns the database named in MONGODB_URI (afyahakiki). Datetimes come back timezone-aware (UTC)."""
    global _client
    if _client is None:
        _client = MongoClient(config.MONGODB_URI, tz_aware=True, serverSelectionTimeoutMS=15000, appname="afyahakiki-analytics")
    return _client.get_default_database()


def ping() -> bool:
    try:
        get_db().command("ping")
        return True
    except Exception:
        return False
