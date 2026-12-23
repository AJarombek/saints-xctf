#!/bin/sh

# Install the CocoaPods dependencies in Xcode Cloud, which runs this script after it clones the repository.
# Author: Andrew Jarombek
# Date: 12/23/2026

set -eu

brew install cocoapods

cd "$CI_PRIMARY_REPOSITORY_PATH/ios"
pod install --deployment
