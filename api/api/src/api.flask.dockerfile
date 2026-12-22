# Dockerfile for the Python Flask API in Production
# Author: Andrew Jarombek
# Date: 6/28/2019

FROM python:3.15

LABEL maintainer="andrew@jarombek.com" \
      version="1.0.0" \
      description="Dockerfile for the Flask SaintsXCTF API in Production"

RUN apt-get update \
    && apt-get install g++

RUN pip install pipenv==2022.12.19

RUN mkdir /logs /src \
    && touch /logs/saints-xctf-api.log

COPY Pipfile Pipfile.lock /src/

RUN cd /src && pipenv install --system

# Copy only what the API runs. A plain "COPY . ." also picks up local files such as credentials.
COPY *.py uwsgi.ini /src/
COPY dao /src/dao
COPY model /src/model
COPY route /src/route
COPY utils /src/utils

WORKDIR /src

ENV FLASK_ENV production
ENV ENV prod

ENV AWS_DEFAULT_REGION us-east-1

STOPSIGNAL SIGTERM
EXPOSE 5000

CMD ["uwsgi", "--ini", "uwsgi.ini"]
