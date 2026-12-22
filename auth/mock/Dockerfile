# Dockerfile which runs a mocked implementation of the SaintsXCTF Auth API.
# Author: Andrew Jarombek
# Date: 10/11/2020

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
      description="Dockerfile which runs a mocked implementation of the SaintsXCTF Auth API."

COPY --from=packages /packages /usr/local

WORKDIR /src
COPY . .

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && openssl genrsa -out jwt_rsa 4096 \
    && openssl rsa -in jwt_rsa -pubout > jwt_rsa.pub

ARG ENV=local
ENV DB_ENV=$ENV

STOPSIGNAL SIGTERM
EXPOSE 5000

ENTRYPOINT ["uwsgi", "--ini", "uwsgi.ini"]
