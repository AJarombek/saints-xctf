"""
Records the memory and MySQL connections of the API during the soak test, and checks that they didn't grow.

    python3 resources.py record samples.csv
    python3 resources.py check samples.csv

Author: Andrew Jarombek
Date: 12/26/2026
"""

import csv
import os
import shlex
import subprocess
import sys
import time
from statistics import median
from typing import NamedTuple

MAX_MEMORY_GROWTH_MIB = float(os.getenv("MAX_MEMORY_GROWTH_MIB", "15"))
MAX_CONNECTION_GROWTH = float(os.getenv("MAX_CONNECTION_GROWTH", "1"))

SECONDS_BETWEEN_SAMPLES = 10
WINDOW_SECONDS = 600


class Sample(NamedTuple):
    seconds: float
    memory_mib: float
    connections: int


def sum_memory(processes: str) -> float:
    """
    Add up the resident memory of the API's processes.  This counts the memory that they share more than once, unlike
    docker stats.  uWSGI's processes start as copies that share most of their memory, and each one gets its own copy of
    about 30 MiB at the first full garbage collection.  docker stats shows that as growth, although nothing leaks.
    :param processes: Output of "docker top": a header, and the PID and memory in KiB of each process.
    :return: Memory in MiB.
    """
    _, *lines = processes.splitlines()
    return sum(int(line.split()[1]) for line in lines) / 1024


def get_growth(samples: list[Sample], field: str) -> tuple[float, float]:
    """
    Compare the first and last ten minutes of the test.  In a test of less than half an hour, they are its first and
    last third, so that there's still time between them.  With medians, the first minute, when the processes are still
    loading code and connecting to the database, doesn't count as growth.
    :param samples: Samples of the whole test, oldest first.
    :param field: The field to compare.
    :return: Median of the field in the first and in the last period.
    """
    start, end = samples[0].seconds, samples[-1].seconds
    window = min(WINDOW_SECONDS, (end - start) / 3)

    first = [getattr(s, field) for s in samples if s.seconds <= start + window]
    last = [getattr(s, field) for s in samples if s.seconds >= end - window]
    return median(first), median(last)


def check(samples: list[Sample]) -> bool:
    """
    Check that the memory and connections of the API stayed within their limits.
    :param samples: Samples of the whole test, oldest first.
    :return: True if they did, False otherwise.
    """
    if len(samples) < 3:
        print("There are too few samples to compare.")
        return False

    passed = True

    for field, name, limit in (
        ("memory_mib", "Memory of the API in MiB", MAX_MEMORY_GROWTH_MIB),
        ("connections", "MySQL connections of the API", MAX_CONNECTION_GROWTH),
    ):
        first, last = get_growth(samples, field)
        print(f"{name}: {first:.1f} to {last:.1f} (limit {limit:+g})")
        passed = passed and last - first <= limit

    return passed


def run(command: str) -> str:
    """
    Run a command.
    :param command: The command and its arguments.
    :return: What the command prints.
    """
    return subprocess.run(
        shlex.split(command), check=True, stdout=subprocess.PIPE, text=True
    ).stdout.strip()


def record(path: str) -> None:
    """
    Add samples to a file until the process is stopped.
    :param path: Path of a CSV file.
    """
    api = run("docker compose ps --quiet api")
    address = run(
        "docker inspect --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "
        + api
    )
    # The mocked Auth API uses the same database, so only connections from the API's address count.
    query = f"SELECT COUNT(*) FROM performance_schema.processlist WHERE host LIKE '{address}:%'"

    with open(path, "w", encoding="utf-8") as file:
        writer = csv.writer(file)

        while True:
            memory_mib = sum_memory(run(f"docker top {api} -eo pid,rss"))
            connections = run(
                "docker compose exec -T --env=MYSQL_PWD=saintsxctf db "
                f'mysql --user=root --skip-column-names --execute="{query}"'
            )
            writer.writerow((time.monotonic(), memory_mib, connections))
            file.flush()
            time.sleep(SECONDS_BETWEEN_SAMPLES)


def main() -> None:
    """
    Record samples, or check the samples of a test that is done.
    """
    command, path = sys.argv[1:]

    if command == "record":
        record(path)
    else:
        with open(path, encoding="utf-8") as file:
            samples = [
                Sample(float(s), float(m), int(c)) for s, m, c in csv.reader(file)
            ]

        sys.exit(0 if check(samples) else 1)


if __name__ == "__main__":
    main()
