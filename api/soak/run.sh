#!/usr/bin/env bash

# Run the soak test of the API with Docker Compose.  It fails if there are errors, or if the API gets slow, or uses more
# and more memory or database connections.  README.rst has the limits and how to change them.
# Author: Andrew Jarombek
# Date: 12/26/2026

set -euo pipefail

cd "$(dirname "$0")"

# Nginx limits how often one address can sign in, so 20 users that start one per second are close to the most it allows.
export LOCUST_USERS="${LOCUST_USERS:-20}"
export LOCUST_SPAWN_RATE="${LOCUST_SPAWN_RATE:-1}"
export LOCUST_RUN_TIME="${LOCUST_RUN_TIME:-30m}"

samples="$(mktemp)"
recorder=""
status=1

stop() {
    if [ -n "$recorder" ]; then
        kill "$recorder" 2> /dev/null || true
    fi

    if [ "$status" -ne 0 ]; then
        docker compose logs --tail 50
    fi

    docker compose down --volumes
    rm "$samples"
}

trap stop EXIT

docker compose build
docker compose up --detach --wait

python3 resources.py record "$samples" &
recorder=$!

passed=true
docker compose run --rm -T locust || passed=false

# If this fails, the recorder stopped too early, so there aren't samples of the whole test.
kill "$recorder"
python3 resources.py check "$samples" || passed=false

if [ "$passed" = true ]; then
    status=0
fi

exit "$status"
