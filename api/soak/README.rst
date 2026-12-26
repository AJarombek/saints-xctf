Overview
--------

Soak test which gives the API half an hour of steady traffic, to find problems that only show after a while: memory
leaks, database connections that aren't returned, and slow requests.  The ``API Soak Test`` workflow runs it every week.

Everything runs in local containers: the images that production uses (Nginx and uWSGI with 5 processes), MySQL with the
data of the integration tests, the mocked Auth API, and `Locust <https://locust.io>`_, which makes the requests.  Their
network has no access to the internet, so the test can't reach production, AWS or anyone's inbox.  Don't point it at
another environment.

Commands
--------

.. code-block:: bash

    # Run the whole test.  This only needs Docker and Python.
    ./run.sh

    # Try it for a few minutes.  Tests of less than half an hour compare their first and last third instead of their
    # first and last ten minutes.
    LOCUST_RUN_TIME=3m ./run.sh

    # Use another limit, for example to see the test fail.
    LOCUST_RUN_TIME=3m MAX_P95_MILLISECONDS=1 ./run.sh

    # Test the checks for memory and connections
    python3 -m unittest

Runs can't be longer than an hour, because that's when the sessions from the mocked Auth API end.

Limits
------

The test fails when a result is over its limit.  The limits are based on a run of 30 minutes on 12/26/2026, in a
container with 4 cores: 20 users made 19,298 requests.

+----------------------------+---------+---------+---------------------------------------------------------------------+
| Variable                   | Limit   | Result  | Description                                                         |
+============================+=========+=========+=====================================================================+
| ``MAX_ERROR_RATE``         | 0.001   | 0       | Part of the requests that failed.                                   |
+----------------------------+---------+---------+---------------------------------------------------------------------+
| ``MAX_P95_MILLISECONDS``   | 100     | 20      | 95th percentile latency.  It was 38 while the machine was busy.     |
+----------------------------+---------+---------+---------------------------------------------------------------------+
| ``MAX_MEMORY_GROWTH_MIB``  | 15      | 2.5     | Growth of the API's memory between the first and last ten minutes.  |
|                            |         |         | The limit is about 1 KiB per request.                               |
+----------------------------+---------+---------+---------------------------------------------------------------------+
| ``MAX_CONNECTION_GROWTH``  | 1       | 0       | Growth of the API's MySQL connections between the first and last    |
|                            |         |         | ten minutes.  Each of the 5 processes keeps one open.               |
+----------------------------+---------+---------+---------------------------------------------------------------------+

Memory is the sum of what the API's processes use, not the total from ``docker stats``.  The processes start as copies
that share memory, and each one gets its own copy of about 30 MiB at its first full garbage collection.  ``docker stats``
shows that as growth, although nothing leaks.

Files
-----

+------------------------+---------------------------------------------------------------------------------------------+
| Filename               | Description                                                                                 |
+========================+=============================================================================================+
| ``run.sh``             | Starts the containers, runs the test, checks the results and removes the containers.        |
+------------------------+---------------------------------------------------------------------------------------------+
| ``docker-compose.yml`` | The API, everything it depends on, and Locust.                                              |
+------------------------+---------------------------------------------------------------------------------------------+
| ``locustfile.py``      | The traffic, and the limits on errors and latency.                                          |
+------------------------+---------------------------------------------------------------------------------------------+
| ``resources.py``       | Records the API's memory and MySQL connections, and checks their growth.                    |
+------------------------+---------------------------------------------------------------------------------------------+
| ``testResources.py``   | Tests for ``resources.py``.  The ``API Integration Test`` workflow runs them.               |
+------------------------+---------------------------------------------------------------------------------------------+
