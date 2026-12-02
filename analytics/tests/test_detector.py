"""Unit tests for the anomaly rules in Table 4.5 (run: python -m unittest -v)."""
import unittest
from datetime import datetime, timedelta, timezone

from afya_analytics.config import DEFAULT_THRESHOLDS as T
from afya_analytics.detector import evaluate

T0 = datetime(2026, 10, 31, 9, 0, tzinfo=timezone.utc)
NAIROBI = (-1.286, 36.817)
MOMBASA = (-4.043, 39.668)
NAKURU = (-0.303, 36.08)
KISUMU = (-0.092, 34.768)
THIKA = (-1.033, 37.069)  # about 39 km from Nairobi CBD
UHURU_HOSPITAL = {"lat": -1.3, "lng": 36.807}


def scan(i, where, minutes_after=0, county=None):
    return {"id": i, "lat": where[0] if where else None, "lng": where[1] if where else None, "county": county, "at": T0 + timedelta(minutes=minutes_after)}


def types(findings):
    return sorted(f["alertType"] for f in findings)


class ImpossibleTravelTests(unittest.TestCase):
    def test_nairobi_then_mombasa_in_40_minutes_is_flagged(self):
        prev, now = scan("a", NAIROBI), scan("b", MOMBASA, 40)
        f = [x for x in evaluate(now, [prev], [], T) if x["alertType"] == "IMPOSSIBLE_TRAVEL"]
        self.assertEqual(len(f), 1)
        self.assertGreater(f[0]["speedKmh"], T["vMaxKmh"])
        self.assertAlmostEqual(f[0]["distanceKm"], 440.7, delta=1)
        self.assertEqual(f[0]["minutes"], 40)
        self.assertEqual(f[0]["scanIds"], ["a", "b"])
        self.assertLessEqual(f[0]["riskScore"], 99)

    def test_same_trip_by_road_over_8_hours_is_not_flagged(self):
        prev, now = scan("a", NAIROBI), scan("b", MOMBASA, 8 * 60)  # about 55 km/h
        self.assertNotIn("IMPOSSIBLE_TRAVEL", types(evaluate(now, [prev], [], T)))

    def test_short_hop_below_dmin_is_ignored_even_if_fast(self):
        prev, now = scan("a", NAIROBI), scan("b", (-1.29, 36.85), 1)  # under 5 km, GPS noise
        self.assertNotIn("IMPOSSIBLE_TRAVEL", types(evaluate(now, [prev], [], T)))

    def test_compares_with_most_recent_located_scan_only(self):
        old = scan("old", MOMBASA, -600)
        prev = scan("prev", NAIROBI, -30)
        now = scan("now", (-1.29, 36.82))
        self.assertNotIn("IMPOSSIBLE_TRAVEL", types(evaluate(now, [old, prev], [], T)))

    def test_lower_vmax_threshold_changes_the_outcome(self):
        prev, now = scan("a", NAIROBI), scan("b", NAKURU, 90)  # about 107 km/h
        self.assertNotIn("IMPOSSIBLE_TRAVEL", types(evaluate(now, [prev], [], T)))
        self.assertIn("IMPOSSIBLE_TRAVEL", types(evaluate(now, [prev], [], {**T, "vMaxKmh": 80})))


class LocationMismatchTests(unittest.TestCase):
    def test_scan_at_registered_facility_is_fine(self):
        self.assertNotIn("LOCATION_MISMATCH", types(evaluate(scan("a", (-1.301, 36.808)), [], [UHURU_HOSPITAL], T)))

    def test_scan_far_from_every_facility_is_flagged(self):
        f = evaluate(scan("a", KISUMU), [], [UHURU_HOSPITAL], T)
        self.assertEqual(types(f), ["LOCATION_MISMATCH"])
        self.assertGreater(f[0]["distanceKm"], T["radiusKm"])

    def test_any_affiliated_facility_counts(self):
        kisumu_clinic = {"lat": -0.093, "lng": 34.769}
        self.assertNotIn("LOCATION_MISMATCH", types(evaluate(scan("a", KISUMU), [], [UHURU_HOSPITAL, kisumu_clinic], T)))

    def test_multi_county_practitioner_scanned_in_either_registered_county_is_not_flagged(self):
        nairobi_offset = (-1.252, 36.817)  # >3.8 km from UHURU_HOSPITAL, still inside Nairobi County
        self.assertEqual(
            types(evaluate(scan("a", nairobi_offset, county="Nairobi"), [], [UHURU_HOSPITAL], T, ["Nairobi", "Kisumu"])),
            [],
        )
        self.assertEqual(
            types(evaluate(scan("b", KISUMU, county="Kisumu"), [], [UHURU_HOSPITAL], T, ["Nairobi", "Kisumu"])),
            [],
        )

    def test_multi_county_practitioner_scanned_in_unregistered_county_is_flagged(self):
        f = evaluate(scan("a", MOMBASA, county="Mombasa"), [], [UHURU_HOSPITAL], T, ["Nairobi", "Kisumu"])
        self.assertEqual(types(f), ["LOCATION_MISMATCH"])
        self.assertIn("Mombasa", f[0]["detail"])
        self.assertIn("Nairobi, Kisumu", f[0]["detail"])


class HighFrequencyTests(unittest.TestCase):
    def test_three_distant_sites_within_an_hour_is_flagged(self):
        history = [scan("a", NAIROBI, 0), scan("b", NAKURU, 15)]
        f = [x for x in evaluate(scan("c", KISUMU, 30), history, [], T) if x["alertType"] == "HIGH_FREQUENCY"]
        self.assertEqual(len(f), 1)
        self.assertEqual(sorted(f[0]["scanIds"]), ["a", "b", "c"])

    def test_two_sites_is_not_enough(self):
        history = [scan("a", NAIROBI, 0)]
        self.assertNotIn("HIGH_FREQUENCY", types(evaluate(scan("b", THIKA, 30), history, [], T)))

    def test_scans_outside_the_window_are_ignored(self):
        history = [scan("a", NAIROBI, -300), scan("b", NAKURU, -200)]
        self.assertNotIn("HIGH_FREQUENCY", types(evaluate(scan("c", KISUMU, 0), history, [], T)))

    def test_repeated_scans_at_one_site_are_one_site(self):
        history = [scan(str(i), NAIROBI, i) for i in range(5)]
        self.assertNotIn("HIGH_FREQUENCY", types(evaluate(scan("x", (-1.287, 36.818), 6), history, [], T)))


class PrivacyAndEdgeCaseTests(unittest.TestCase):
    def test_scan_without_location_produces_no_findings(self):
        self.assertEqual(evaluate(scan("a", None), [scan("b", NAIROBI)], [UHURU_HOSPITAL], T), [])

    def test_history_without_location_is_ignored(self):
        self.assertEqual(types(evaluate(scan("a", (-1.301, 36.808)), [scan("b", None, -5)], [UHURU_HOSPITAL], T)), [])

    def test_genuine_daily_use_produces_no_alerts(self):
        history = [scan(str(i), (-1.3005, 36.8072), -i * 120) for i in range(1, 6)]
        self.assertEqual(evaluate(scan("now", (-1.3001, 36.8069)), history, [UHURU_HOSPITAL], T), [])


if __name__ == "__main__":
    unittest.main()
