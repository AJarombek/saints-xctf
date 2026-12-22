/**
 * Get a signed URL for uploading a profile picture to an AWS S3 bucket.
 * @author Andrew Jarombek
 * @since 8/19/2021
 */

const signUpload = require('aws-lambda-pictures');

exports.handler = async (event) => signUpload('profile', event.username, event.contentType);
