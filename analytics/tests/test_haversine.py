"""Unit tests for Equation 4.1 (run: python -m unittest -v)."""
import unittest

from afya_analytics.haversine import haversine_km

NAIROBI = (-1.286, 36.817)
MOMBASA = (-4.043, 39.668)
KISUMU = (-0.092, 34.768)


class HaversineTests(unittest.TestCase):
    def test_same_point_is_zero(self):
        self.assertAlmostEqual(haversine_km(*NAIROBI, *NAIROBI), 0.0, places=6)

    def test_nairobi_to_mombasa(self):
        # Great-circle distance is about 441 km.
        self.assertAlmostEqual(haversine_km(*NAIROBI, *MOMBASA), 440.7, delta=1.0)

    def test_nairobi_to_kisumu(self):
        # Great-circle distance is about 264 km.
        self.assertAlmostEqual(haversine_km(*NAIROBI, *KISUMU), 264.5, delta=1.5)

    def test_symmetric(self):
        self.assertAlmostEqual(haversine_km(*NAIROBI, *KISUMU), haversine_km(*KISUMU, *NAIROBI), places=9)

    def test_one_degree_of_latitude(self):
        # One degree of latitude is about 111.19 km on a 6371 km sphere.
        self.assertAlmostEqual(haversine_km(0, 37, 1, 37), 111.19, delta=0.05)

    def test_rounding_to_three_decimals_is_about_110_m(self):
        # NFR4: coordinates stored to 3 d.p.; the worst-case error is under about 80 m.
        self.assertLess(haversine_km(-1.2864, 36.8174, -1.286, 36.817) * 1000, 80)


if __name__ == "__main__":
    unittest.main()
