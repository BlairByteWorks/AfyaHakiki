"""Anomaly rules (Figure 4.4, Table 4.5). Pure functions: no database access, easy to unit-test.

A scan is a dict: {"id", "lat", "lng", "at"} where "at" is a timezone-aware datetime
and lat/lng may be None when the user did not share a location.
An anchor is a registered facility location: {"lat", "lng"}.
"""
import math
from datetime import timedelta

from .haversine import haversine_km


def js_round(x: float) -> int:
    """Round half up, matching JavaScript Math.round (Python's round() rounds half to even)."""
    return int(math.floor(x + 0.5))


def num(x) -> str:
    """Print 200 rather than 200.0 in alert text."""
    return str(int(x)) if float(x).is_integer() else str(x)


def _dist(a, b) -> float:
    return haversine_km(a["lat"], a["lng"], b["lat"], b["lng"])


def evaluate(scan: dict, history: list, anchors: list, t: dict, registered_counties: list = None) -> list:
    """Returns a list of findings for one new scan, given that credential's earlier scans."""
    if scan.get("lat") is None or scan.get("lng") is None:
        return []
    located = sorted(
        (h for h in history if h["id"] != scan["id"] and h.get("lat") is not None and h.get("lng") is not None),
        key=lambda h: h["at"],
        reverse=True,
    )
    findings = []

    # Rule A: impossible travel. Distance above Dmin AND implied speed above Vmax.
    if located:
        prev = located[0]
        d = _dist(scan, prev)
        minutes = max(1.0, (scan["at"] - prev["at"]).total_seconds() / 60)
        v = d / (minutes / 60)
        if d > t["dMinKm"] and v > t["vMaxKmh"]:
            findings.append({
                "alertType": "IMPOSSIBLE_TRAVEL",
                "riskScore": min(99, js_round(60 + math.log10(v / t["vMaxKmh"] + 1) * 40)),
                "detail": f"{d:.0f} km in {minutes:.0f} min implies {v:.0f} km/h, above the {num(t['vMaxKmh'])} km/h limit.",
                "distanceKm": round(d, 1),
                "minutes": js_round(minutes),
                "speedKmh": js_round(v),
                "scanIds": [prev["id"], scan["id"]],
            })

    # Rule B: location mismatch.
    reg_list = [str(c).strip() for c in (registered_counties or []) if str(c).strip()]
    reg_set = {c.lower() for c in reg_list}
    scan_county = str(scan.get("county") or "").strip()

    if reg_set and scan_county:
        if scan_county.lower() not in reg_set:
            nearest = min(_dist(scan, a) for a in anchors) if anchors else None
            finding = {
                "alertType": "LOCATION_MISMATCH",
                "riskScore": min(90, js_round(35 + min(nearest, 400) / 8)) if nearest is not None else 55,
                "detail": (
                    f"Scanned in {scan_county} (not registered in this county; registered in {', '.join(reg_list)}) — {nearest:.1f} km from nearest registered facility."
                    if nearest is not None
                    else f"Scanned in {scan_county} (not registered in this county; registered in {', '.join(reg_list)})."
                ),
                "scanIds": [scan["id"]],
            }
            if nearest is not None:
                finding["distanceKm"] = round(nearest, 1)
            findings.append(finding)
    elif anchors:
        nearest = min(_dist(scan, a) for a in anchors)
        if nearest > t["radiusKm"]:
            findings.append({
                "alertType": "LOCATION_MISMATCH",
                "riskScore": min(90, js_round(35 + min(nearest, 400) / 8)),
                "detail": f"Scanned {nearest:.1f} km from the nearest registered facility (limit {num(t['radiusKm'])} km).",
                "distanceKm": round(nearest, 1),
                "scanIds": [scan["id"]],
            })

    # Rule C: high frequency. N or more distinct sites (more than Dmin apart) within window T.
    window_start = scan["at"] - timedelta(minutes=t["windowMin"])
    recent = [scan] + [h for h in located if h["at"] >= window_start]
    sites = []
    for s in recent:
        if all(_dist(x, s) > t["dMinKm"] for x in sites):
            sites.append(s)
    if len(sites) >= t["maxSites"]:
        findings.append({
            "alertType": "HIGH_FREQUENCY",
            "riskScore": min(95, 55 + len(sites) * 10),
            "detail": f"{len(sites)} distinct sites more than {num(t['dMinKm'])} km apart within {num(t['windowMin'])} min.",
            "scanIds": [s["id"] for s in sites],
        })
    return findings
