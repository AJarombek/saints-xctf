# Dockerfile for the Python Flask API in Production
# Author: Andrew Jarombek
# Date: 6/28/2019

FROM python:3.14-slim AS packages

# uWSGI doesn't publish a compiled package.
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libc6-dev

RUN pip install --no-cache-dir pipenv==2026.14.4

WORKDIR /build
COPY Pipfile Pipfile.lock ./
RUN pipenv requirements --hash > requirements.txt \
    && pip install --no-cache-dir --prefix=/packages --require-hashes -r requirements.txt

FROM python:3.14-slim

LABEL maintainer="andrew@jarombek.com" \
      version="1.0.0" \
      description="Dockerfile for the Flask SaintsXCTF API in Production"

COPY --from=packages /packages /usr/local

RUN useradd --system api \
    && mkdir /logs /src \
    && touch /logs/saints-xctf-api.log \
    && chown -R api /logs

# Copy only what the API runs. A plain "COPY . ." also picks up local files such as credentials.
COPY *.py uwsgi.ini /src/
COPY dao /src/dao
COPY model /src/model
COPY route /src/route
COPY utils /src/utils

WORKDIR /src
USER api

ENV FLASK_ENV=production
ENV ENV=prod

ENV AWS_DEFAULT_REGION=us-east-1

STOPSIGNAL SIGTERM
EXPOSE 5000

CMD ["uwsgi", "--ini", "uwsgi.ini"]
