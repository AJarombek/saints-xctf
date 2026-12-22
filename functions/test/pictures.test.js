/**
 * Tests for the functions that sign picture uploads.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const assert = require('node:assert/strict');
const { test } = require('node:test');

process.env.ENV = 'test';
process.env.AWS_ACCESS_KEY_ID = 'test';
process.env.AWS_SECRET_ACCESS_KEY = 'test';

const signUpload = require('../aws-lambda-pictures');

test('signs a URL that the web application can upload a picture to', async () => {
    const { uploadUrl, key } = await signUpload('profile', 'andy', 'image/png');
    const url = new URL(uploadUrl);

    assert.match(key, /^test\/profile\/andy\/\d+\.png$/);
    assert.equal(url.host, 's3.amazonaws.com');
    assert.equal(url.pathname, `/uasset.saintsxctf.com/${key}`);
    assert.equal(url.searchParams.get('X-Amz-Expires'), '300');
    assert.equal(url.searchParams.get('X-Amz-SignedHeaders'), 'content-type;host');
});

test('uses the jpg extension for a JPEG', async () => {
    const { key } = await signUpload('group', 7, 'image/jpeg');
    assert.match(key, /^test\/group\/7\/\d+\.jpg$/);
});

test('refuses files that are not pictures', async () => {
    for (const contentType of ['text/html', 'image/svg+xml', '', undefined]) {
        await assert.rejects(signUpload('profile', 'andy', contentType), /Pictures must be/);
    }
});

test('refuses owners that would change the path', async () => {
    for (const owner of ['../group/7', 'andy/x', '', '..']) {
        await assert.rejects(signUpload('profile', owner, 'image/png'), /Invalid picture owner/);
    }
});
