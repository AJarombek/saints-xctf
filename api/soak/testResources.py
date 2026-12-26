"""
Test suite for the checks on the API's memory and MySQL connections (api/soak/resources.py)
Author: Andrew Jarombek
Date: 12/26/2026
"""

import unittest
from contextlib import redirect_stdout
from io import StringIO

from resources import Sample, check, get_growth, sum_memory


def create_samples(minutes: int, memory_mib=200.0, connections=5) -> list[Sample]:
    """
    Create a sample for every minute of a test, including its start and end.
    :param minutes: Length of the test.
    :param memory_mib: Used memory, or a function that returns it for a minute of the test.
    :param connections: Number of MySQL connections, or a function that returns it for a minute of the test.
    :return: The samples, oldest first.
    """
    return [
        Sample(
            # The clock doesn't start at zero.
            seconds=5000 + minute * 60,
            memory_mib=memory_mib(minute) if callable(memory_mib) else memory_mib,
            connections=connections(minute) if callable(connections) else connections,
        )
        for minute in range(minutes + 1)
    ]


class TestResources(unittest.TestCase):
    def check(self, samples: list[Sample]) -> bool:
        """
        Check samples without printing the result.
        """
        with redirect_stdout(StringIO()):
            return check(samples)

    def test_sum_memory(self) -> None:
        """
        Test that the memory of every process counts, in MiB.
        """
        processes = "PID   RSS\n7     102400\n8     1024\n9     512"
        self.assertEqual(sum_memory(processes), 101.5)

    def test_compares_first_and_last_ten_minutes(self) -> None:
        """
        Test that only the first and last ten minutes of a long test count.
        """
        samples = create_samples(40, memory_mib=lambda m: 100 + m)
        self.assertEqual(get_growth(samples, "memory_mib"), (105, 135))

    def test_compares_first_and_last_third_of_short_test(self) -> None:
        """
        Test that the periods of a short test don't overlap.
        """
        samples = create_samples(6, memory_mib=lambda m: 100 + m)
        self.assertEqual(get_growth(samples, "memory_mib"), (101, 105))

    def test_steady_resources_pass(self) -> None:
        """
        Test that memory that goes up and down, without growing, passes.
        """
        samples = create_samples(30, memory_mib=lambda m: 200 + 50 * (m % 2))
        self.assertTrue(self.check(samples))

    def test_start_of_api_passes(self) -> None:
        """
        Test that the memory and connections that the API needs for its first requests aren't growth.
        """
        samples = create_samples(
            30,
            memory_mib=lambda m: 200 if m > 0 else 0,
            connections=lambda m: 5 if m > 0 else 0,
        )
        self.assertTrue(self.check(samples))

    def test_memory_leak_fails(self) -> None:
        """
        Test that memory that keeps growing fails, while the connections are steady.
        """
        samples = create_samples(30, memory_mib=lambda m: 200 + 5 * m)
        self.assertFalse(self.check(samples))

    def test_connection_leak_fails(self) -> None:
        """
        Test that connections that aren't returned fail, while the memory is steady.
        """
        samples = create_samples(30, connections=lambda m: 5 + m // 5)
        self.assertFalse(self.check(samples))

    def test_missing_samples_fail(self) -> None:
        """
        Test that a test without enough samples to compare fails.
        """
        self.assertFalse(self.check([]))
        self.assertFalse(self.check(create_samples(1)))


if __name__ == "__main__":
    unittest.main()
