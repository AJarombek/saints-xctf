/**
 * Module to upload profile and group pictures to the uasset.saintsxctf.com S3 bucket.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const { PutObjectCommand, S3Client } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const BUCKET = 'uasset.saintsxctf.com';

// File extensions for the only picture types that can be uploaded.
const EXTENSIONS = { 'image/gif': 'gif', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Uploads go through the web application's /s3 proxy, so URLs are signed for the host that it forwards to.
const s3 = new S3Client({
    region: 'us-east-1',
    endpoint: 'https://s3.amazonaws.com',
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED'
});

/**
 * Get a URL that a picture can be uploaded to for the next five minutes.
 * @param folder Folder the picture belongs in, either 'profile' or 'group'.
 * @param owner Username or group id that the picture belongs to.
 * @param contentType MIME type of the picture.
 * @return {Promise<{uploadUrl: string, key: string}>} The URL, and the S3 key that the picture will have.
 */
async function signUpload(folder, owner, contentType) {
    const extension = EXTENSIONS[contentType];

    if (!extension) {
        throw new Error('Pictures must be a GIF, JPEG, PNG or WebP.');
    }

    const key = `${ownerPath(folder, owner)}/${Date.now()}.${extension}`;
    const command = new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType });
    // Signing the content type means that S3 refuses a file that is sent as any other type.
    const uploadUrl = await getSignedUrl(s3, command, {
        expiresIn: 300,
        signableHeaders: new Set(['host', 'content-type'])
    });

    return { uploadUrl, key };
}

/**
 * Get the path of the S3 folder for a user or group.
 * @param folder Folder the picture belongs in, either 'profile' or 'group'.
 * @param owner Username or group id that the picture belongs to.
 * @return {string} The path of the S3 folder.
 */
function ownerPath(folder, owner) {
    if (!/^[\w-][\w.@-]*$/.test(String(owner))) {
        throw new Error('Invalid picture owner.');
    }

    return `${process.env.ENV}/${folder}/${owner}`;
}

module.exports = signUpload;
