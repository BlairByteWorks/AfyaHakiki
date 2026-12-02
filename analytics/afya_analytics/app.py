"""Flask application: the analytics tier's HTTP interface."""
import hmac
import time
from datetime import datetime

from bson import ObjectId
from flask import Flask, jsonify, request

from . import __version__, config
from .db import get_db, ping
from .detector import evaluate
from .haversine import haversine_km
from .service import analyse_scan, get_thresholds


def _json_safe(findings):
    return [{**f, "scanIds": [str(i) for i in f["scanIds"]]} for f in findings]


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024  # reject oversized requests

    @app.before_request
    def require_key():
        """Only the Node API may call the service: it must send the shared ANALYTICS_KEY."""
        if request.path == "/health":
            return None
        sent = request.headers.get("X-Analytics-Key", "")
        if not config.ANALYTICS_KEY or not hmac.compare_digest(sent, config.ANALYTICS_KEY):
            return jsonify(error="Missing or invalid X-Analytics-Key"), 401
        return None

    @app.get("/health")
    def health():
        return jsonify(status="ok", service="afyahakiki-analytics", version=__version__, database="connected" if ping() else "disconnected")

    @app.post("/api/v1/analyse")
    def analyse():
        """Called by the Node API after every stored scan (Figure 4.12, messages 16-19)."""
        body = request.get_json(silent=True) or {}
        scan_id = str(body.get("scanId", ""))
        if not ObjectId.is_valid(scan_id):
            return jsonify(error="scanId must be a 24-character ObjectId"), 400
        started = time.perf_counter()
        result = analyse_scan(get_db(), ObjectId(scan_id))
        if not result["found"]:
            return jsonify(error="Scan not found"), 404
        elapsed = round((time.perf_counter() - started) * 1000, 1)
        app.logger.info("analyse %s -> %s in %sms", scan_id, [f["alertType"] for f in result["findings"]] or "no anomaly", elapsed)
        return jsonify(scanId=scan_id, findings=_json_safe(result["findings"]), alertIds=[str(i) for i in result["alertIds"]], elapsedMs=elapsed)

    @app.post("/api/v1/evaluate")
    def evaluate_only():
        """Runs the rules on supplied points without touching the database (for testing and demonstration).

        Body: {"scan": {"lat", "lng", "at"}, "history": [{"lat", "lng", "at"}], "anchors": [{"lat", "lng"}], "thresholds": {...}}
        "at" values are ISO 8601 timestamps, for example 2026-10-31T09:00:00Z.
        """
        body = request.get_json(silent=True) or {}
        try:
            def scan(s, i):
                return {"id": i, "lat": s.get("lat"), "lng": s.get("lng"), "county": s.get("county"), "at": datetime.fromisoformat(str(s["at"]).replace("Z", "+00:00"))}
            current = scan(body["scan"], "scan")
            history = [scan(h, f"history[{i}]") for i, h in enumerate(body.get("history", []))]
            anchors = [{"lat": float(a["lat"]), "lng": float(a["lng"])} for a in body.get("anchors", [])]
            registered_counties = body.get("registeredCounties") or []
        except (KeyError, TypeError, ValueError) as err:
            return jsonify(error=f"Invalid body: {err}"), 400
        thresholds = {**get_thresholds(get_db()), **(body.get("thresholds") or {})} if ping() else {**config.DEFAULT_THRESHOLDS, **(body.get("thresholds") or {})}
        return jsonify(thresholds=thresholds, findings=_json_safe(evaluate(current, history, anchors, thresholds, registered_counties)))

    @app.get("/api/v1/distance")
    def distance():
        """Haversine distance between two points: /api/v1/distance?from=-1.286,36.817&to=-4.043,39.668"""
        try:
            a = [float(x) for x in request.args["from"].split(",")]
            b = [float(x) for x in request.args["to"].split(",")]
        except (KeyError, ValueError):
            return jsonify(error="Use ?from=lat,lng&to=lat,lng"), 400
        return jsonify(distanceKm=round(haversine_km(a[0], a[1], b[0], b[1]), 3))

    @app.errorhandler(413)
    def too_large(_):
        return jsonify(error="Request body too large"), 413

    @app.errorhandler(Exception)
    def failed(err):
        app.logger.exception(err)
        return jsonify(error="Internal analytics error"), 500

    return app
