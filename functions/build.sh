#!/usr/bin/env bash

# Build the AWS Lambda deployment packages and place them where the Terraform configuration expects them.
# The AWS SDK is left out, since the Node.js runtime on AWS Lambda includes it.
# Author: Andrew Jarombek
# Date: 12/22/2026

set -euo pipefail

cd "$(dirname "$0")"
modules="$(cd ../infrastructure/saints-xctf-com-fn/modules && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

cp -R package.json package-lock.json inline-css.js aws-lambda-emails aws-lambda-pictures "$work"
(cd "$work" && npm ci --ignore-scripts --no-audit --no-fund --loglevel=error)

# package <function directory> <zip file> <node module>...
package() {
    local directory="$1" zip="$2" stage="$work/stage/$1"
    shift 2

    mkdir -p "$stage/node_modules"
    cp -R "$directory/." "$stage"

    for module in "$@"; do
        cp -RL "$work/node_modules/$module" "$stage/node_modules/"
    done

    if [ -f "$stage/email.css" ]; then
        node "$work/inline-css.js" "$directory" "$stage/email.html"
        rm "$stage/email.css"
    fi

    # Fixed timestamps and order give the same zip file for the same code.
    find "$stage" -exec touch -t 202001010000 {} +
    rm -f "$zip"
    (cd "$stage" && find . -type f | LC_ALL=C sort | zip -qX "$zip" -@)
    echo "Built $(basename "$zip")"
}

package forgot-password "$modules/email-lambda/SaintsXCTFForgotPasswordEmail.zip" aws-lambda-emails nodemailer
package send-activation "$modules/email-lambda/SaintsXCTFActivationCodeEmail.zip" aws-lambda-emails nodemailer
package report "$modules/email-lambda/SaintsXCTFReportEmail.zip" aws-lambda-emails nodemailer
package welcome "$modules/email-lambda/SaintsXCTFWelcomeEmail.zip" aws-lambda-emails nodemailer
package signed-url-profile-picture "$modules/uasset-lambda/SaintsXCTFUassetSignedUrlUser.zip" aws-lambda-pictures
package signed-url-group-picture "$modules/uasset-lambda/SaintsXCTFUassetSignedUrlGroup.zip" aws-lambda-pictures
