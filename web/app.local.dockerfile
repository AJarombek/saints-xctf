# Application server Dockerfile for the SaintsXCTF web application meant for local use.
# Author: Andrew Jarombek
# Date: 7/22/2020

FROM node:24-bookworm-slim AS base

WORKDIR /src

COPY package.json yarn.lock ./
RUN CYPRESS_INSTALL_BINARY=0 PUPPETEER_SKIP_DOWNLOAD=1 yarn install --frozen-lockfile

COPY . .
RUN yarn build:local

FROM nginx:1.30 AS host

LABEL maintainer="andrew@jarombek.com" \
      version="1.0.0" \
      description="Dockerfile for running the SaintsXCTF web application locally."

RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.local.conf /etc/nginx/conf.d

COPY --from=base /src/dist /usr/share/nginx/html
