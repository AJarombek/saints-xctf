"""
Test suite for the helper function that compiles statistics (api/src/utils/statistics.py)
Author: Andrew Jarombek
Date: 12/30/2026
"""

import unittest
from decimal import Decimal

from utils.statistics import compile_statistics


class TestStatistics(unittest.TestCase):
    def test_compile_statistics(self) -> None:
        """
        Prove that each statistic has its own key and value, in order, and that it's a float, or 0 without logs.
        """
        miles = {
            ("andy", None, "sunday"): Decimal("40.5"),
            ("andy", "year", "sunday"): Decimal("30"),
            ("andy", "month", "sunday"): Decimal("20"),
            ("andy", "week", "sunday"): Decimal("10"),
        }
        run_miles = {
            ("andy", "run", None, "sunday"): Decimal("4"),
            ("andy", "run", "year", "sunday"): Decimal("3"),
            ("andy", "run", "month", "sunday"): Decimal("2"),
            ("andy", "run", "week", "sunday"): None,
        }
        feel = {
            ("andy", None, "sunday"): Decimal("8.7931"),
            ("andy", "year", "sunday"): Decimal("7"),
            ("andy", "month", "sunday"): Decimal("6"),
            ("andy", "week", "sunday"): None,
        }

        statistics = compile_statistics(
            lambda *args: {"total": miles[args]},
            lambda *args: {"total": run_miles[args]},
            lambda *args: {"average": feel[args]},
            "andy",
            "sunday",
        )

        self.assertEqual(
            [
                ("miles_all_time", 40.5),
                ("miles_past_year", 30.0),
                ("miles_past_month", 20.0),
                ("miles_past_week", 10.0),
                ("run_miles_all_time", 4.0),
                ("run_miles_past_year", 3.0),
                ("run_miles_past_month", 2.0),
                ("run_miles_past_week", 0.0),
                ("feel_all_time", 8.7931),
                ("feel_past_year", 7.0),
                ("feel_past_month", 6.0),
                ("feel_past_week", 0.0),
            ],
            list(statistics.items()),
        )
        for statistic in statistics.values():
            self.assertIsInstance(statistic, float)
