"""Loads a stored scan, runs the rules, and creates or updates alerts (data store D7)."""
from datetime import datetime, timezone

from bson import ObjectId

from . import config
from .detector import evaluate

UNSET = ("distanceKm", "minutes", "speedKmh")


def _as_scan(doc) -> dict:
    loc = doc.get("location") or {}
    coords = loc.get("coordinates") if isinstance(loc, dict) else None
    lng, lat = (coords[0], coords[1]) if coords and len(coords) == 2 else (None, None)
    return {"id": doc["_id"], "lat": lat, "lng": lng, "at": doc["scannedAt"], "county": doc.get("county")}


def _point(doc) -> dict:
    lng, lat = doc["location"]["coordinates"]
    return {"lat": lat, "lng": lng}


def get_thresholds(db) -> dict:
    s = db.settings.find_one({"key": "anomaly_thresholds"})
    return {**config.DEFAULT_THRESHOLDS, **((s or {}).get("value") or {})}


def analyse_scan(db, scan_id: ObjectId) -> dict:
    """Analyses one scan. Returns {"found": bool, "findings": [...], "alertIds": [...]}."""
    scan = db.scan_events.find_one({"_id": scan_id})
    if scan is None:
        return {"found": False, "findings": [], "alertIds": []}
    if not scan.get("credentialId") or not scan.get("location"):
        return {"found": True, "findings": [], "alertIds": []}
    cred = db.credentials.find_one({"credentialId": scan["credentialId"]})
    if cred is None:
        return {"found": True, "findings": [], "alertIds": []}

    anchors, subject_county, registered_counties = [], scan.get("county"), []
    if cred["subjectType"] == "FACILITY":
        f = db.facilities.find_one({"_id": cred["subjectId"]})
        if f:
            anchors, subject_county = [_point(f)], f["county"]
            registered_counties = [f["county"]] if f.get("county") else []
    else:
        p = db.practitioners.find_one({"_id": cred["subjectId"]})
        if p:
            facs = list(db.facilities.find({"_id": {"$in": p.get("facilityIds", [])}}))
            anchors = [_point(f) for f in facs]
            subject_county = p["county"]
            registered_counties = list(
                dict.fromkeys([c for c in [*(p.get("counties") or []), p.get("county"), *(f.get("county") for f in facs)] if c])
            )

    history_docs = list(
        db.scan_events.find(
            {"credentialId": cred["credentialId"], "location": {"$exists": True}, "scannedAt": {"$lte": scan["scannedAt"]}}
        ).sort("scannedAt", -1).limit(50)
    )
    scan_by_id = {str(x["_id"]): x for x in [scan, *history_docs]}
    findings = evaluate(_as_scan(scan), [_as_scan(h) for h in history_docs], anchors, get_thresholds(db), registered_counties)

    now = datetime.now(timezone.utc)
    alert_ids = []
    for f in findings:
        scan_counties = (
            [scan.get("county")]
            if f["alertType"] == "LOCATION_MISMATCH"
            else [scan_by_id.get(str(sid), {}).get("county") for sid in f["scanIds"]]
        )
        involved = list(
            dict.fromkeys([c for c in [*scan_counties, scan.get("county"), *registered_counties, subject_county] if c])
        )

        metrics = {k: f[k] for k in UNSET if k in f}
        open_alert = db.anomaly_alerts.find_one({"credentialId": cred["credentialId"], "alertType": f["alertType"], "status": {"$ne": "RESOLVED"}})
        if open_alert:
            merged_scans = list(dict.fromkeys([*open_alert.get("scanIds", []), *f["scanIds"]]))
            merged_counties = list(
                dict.fromkeys([c for c in [*(open_alert.get("involvedCounties") or []), open_alert.get("county"), *involved] if c])
            )
            update = {
                "$set": {
                    "riskScore": max(open_alert["riskScore"], f["riskScore"]),
                    "detail": f["detail"],
                    "scanIds": merged_scans,
                    "involvedCounties": merged_counties,
                    "updatedAt": now,
                    **metrics,
                }
            }
            missing = {k: "" for k in UNSET if k not in f}
            if missing:
                update["$unset"] = missing
            db.anomaly_alerts.update_one({"_id": open_alert["_id"]}, update)
            alert_ids.append(open_alert["_id"])
        else:
            doc = {
                "credentialId": cred["credentialId"], "alertType": f["alertType"], "riskScore": f["riskScore"], "detail": f["detail"],
                "scanIds": f["scanIds"], **metrics, "county": scan.get("county") or subject_county,
                "involvedCounties": involved,
                "status": "OPEN", "assignedTo": None, "notes": [], "resolvedAt": None, "createdAt": now, "updatedAt": now, "__v": 0,
            }
            alert_ids.append(db.anomaly_alerts.insert_one(doc).inserted_id)
    return {"found": True, "findings": findings, "alertIds": alert_ids}
