#!/usr/bin/env bash

# Bash commands used to set up the web React.js/Node.js application.
# Author: Andrew Jarombek
# Date: 12/25/2019

nvm install 24
nvm use 24
npm install -g yarn@1.22.22
yarn install --frozen-lockfile

# Start Locally
yarn start

# Build Locally
yarn build:local
