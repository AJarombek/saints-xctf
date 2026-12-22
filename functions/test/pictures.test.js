/**
 * Tests for the functions that sign picture uploads.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const assert = require('node:assert/strict');
const { test } = require('node:test');

process.env.API_URL = 'https://api.example.com';
process.env.ENV = 'test';
process.env.AWS_ACCESS_KEY_ID = 'test';
process.env.AWS_SECRET_ACCESS_KEY = 'test';

const signUpload = require('../aws-lambda-pictures');
const { handler: signGroupPicture } = require('../signed-url-group-picture');
const { handler: signProfilePicture } = require('../signed-url-profile-picture');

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

test('signs a profile picture for the user in the request context', async () => {
    const { key } = await signProfilePicture({ username: 'andy', contentType: 'image/png' });
    assert.match(key, /^test\/profile\/andy\//);
});

test('signs a group picture only for admins of that group', async (t) => {
    const group = (group_id, status, user) => ({ group_id, status, user });
    const memberships = [
        { groups: [group(1, 'accepted', 'admin'), group(2, 'accepted', 'user')] },
        { groups: [group(3, 'pending', 'admin')] }
    ];
    const lookup = t.mock.method(globalThis, 'fetch', async () => Response.json({ memberships }));
    const event = { username: 'andy', token: 'abc', contentType: 'image/png' };

    const { key } = await signGroupPicture({ ...event, groupId: 1 });
    assert.match(key, /^test\/group\/1\//);

    const [url, { headers }] = lookup.mock.calls[0].arguments;
    assert.equal(url, 'https://api.example.com/v2/users/memberships/andy');
    assert.equal(headers.Authorization, 'Bearer abc');

    for (const groupId of [2, 3, 4, '1/../2', undefined]) {
        await assert.rejects(signGroupPicture({ ...event, groupId }), /Only an admin/);
    }
});

test('refuses a group picture when memberships are unavailable', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 403 }));
    await assert.rejects(signGroupPicture({ username: 'andy', groupId: 1, contentType: 'image/png' }), /403/);
});
