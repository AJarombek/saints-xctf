# Base Dockerfile for the SaintsXCTF web application.
# Author: Andrew Jarombek
# Date: 7/22/2020

FROM node:24-bookworm-slim

LABEL maintainer="andrew@jarombek.com" \
      version="1.0.0" \
      description="Dockerfile for setting up the SaintsXCTF web application"

WORKDIR /src

COPY package.json yarn.lock ./
RUN CYPRESS_INSTALL_BINARY=0 PUPPETEER_SKIP_DOWNLOAD=1 yarn install --frozen-lockfile

COPY . .
