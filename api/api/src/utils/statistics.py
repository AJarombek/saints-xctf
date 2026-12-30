"""
Compile the exercise statistics of a user or a group.
Author: Andrew Jarombek
Date: 12/30/2026
"""

from typing import Callable

from utils.literals import WeekStart

INTERVALS = {
    "all_time": None,
    "past_year": "year",
    "past_month": "month",
    "past_week": "week",
}


def compile_statistics(
    get_miles: Callable,
    get_miles_by_type: Callable,
    get_feel: Callable,
    name: str,
    week_start: WeekStart,
) -> dict:
    """
    Query the statistics of every time interval and combine them into a single map.
    :param get_miles: LogDao function which gets the miles in an interval.
    :param get_miles_by_type: LogDao function which gets the miles of an exercise type in an interval.
    :param get_feel: LogDao function which gets the average feel in an interval.
    :param name: The username or group name to get statistics for.
    :param week_start: Day on which weeks start.  LogDao only uses it for the week interval.
    :return: The miles, run miles and average feel of each interval, which are 0 if there are no logs.
    """
    miles = {
        f"miles_{key}": float(get_miles(name, interval, week_start)["total"] or 0)
        for key, interval in INTERVALS.items()
    }
    run_miles = {
        f"run_miles_{key}": float(
            get_miles_by_type(name, "run", interval, week_start)["total"] or 0
        )
        for key, interval in INTERVALS.items()
    }
    feel = {
        f"feel_{key}": float(get_feel(name, interval, week_start)["average"] or 0)
        for key, interval in INTERVALS.items()
    }
    return miles | run_miles | feel
