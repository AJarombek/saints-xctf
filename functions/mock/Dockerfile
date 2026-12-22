# Dockerfile which runs a mocked implementation of the SaintsXCTF Function API.
# Author: Andrew Jarombek
# Date: 3/28/2021

FROM python:3.14-slim AS packages

# uWSGI doesn't publish a compiled package.
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libc6-dev \
    && pip install --no-cache-dir pipenv==2026.14.4

WORKDIR /build
COPY Pipfile Pipfile.lock ./
RUN pipenv requirements --hash > requirements.txt \
    && pip install --no-cache-dir --prefix=/packages --require-hashes -r requirements.txt

FROM python:3.14-slim

LABEL maintainer="andrew@jarombek.com" \
      version="1.0.0" \
      description="Dockerfile which runs a mocked implementation of the SaintsXCTF Function API."

COPY --from=packages /packages /usr/local

WORKDIR /src
COPY . .

STOPSIGNAL SIGTERM
EXPOSE 5000

ENTRYPOINT ["uwsgi", "--ini", "uwsgi.ini"]
