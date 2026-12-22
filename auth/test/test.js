/**
 * E2E tests of the SaintsXCTF Auth API (auth.saintsxctf.com).  They only use modules that are built into Node.js.
 * @author Andrew Jarombek
 * @since 7/17/2020
 */

const assert = require('node:assert/strict');
const { describe, it } = require('node:test');

const baseUrl =
  process.env.TEST_ENV === 'prod' ? 'https://auth.saintsxctf.com' : 'https://dev.auth.saintsxctf.com';

const username = process.env.CLIENT_ID ?? 'andy';
const password = process.env.CLIENT_SECRET;

// Tests that sign in need the password of a real user.
const signedIn = { skip: password ? false : 'CLIENT_SECRET is not set' };

/**
 * Make a POST request to the Auth API.
 * @param path Path of the endpoint.
 * @param body Object that is sent as JSON.
 * @return {Promise<*>} The 'result' field of the response.
 */
const post = async (path, body) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200);
  return (await response.json()).result;
};

const decode = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf-8'));

describe('token api', () => {
  it('returns no token without credentials', async () => {
    assert.equal(await post('/token', {}), '{}');
  });

  it('returns no token for an unknown user', async () => {
    assert.equal(await post('/token', { clientId: 'nobody0', clientSecret: 'invalid' }), '{}');
  });

  it('returns a well structured token for valid credentials', signedIn, async () => {
    const token = await post('/token', { clientId: username, clientSecret: password });
    const [header, payload, signature] = token.split('.');

    assert.deepEqual(Object.entries(decode(header)).sort(), [
      ['alg', 'RS256'],
      ['typ', 'JWT'],
    ]);
    assert.ok(signature);

    const claims = decode(payload);
    assert.deepEqual(Object.keys(claims).sort(), ['email', 'exp', 'iat', 'iss', 'name', 'sub']);
    assert.equal(claims.iss, 'auth.saintsxctf.com');
    assert.equal(claims.sub, username);
    assert.ok(claims.exp > claims.iat);
  });
});

describe('authenticate api', () => {
  it('returns false without a token', async () => {
    assert.equal(await post('/authenticate', {}), false);
  });

  it('returns false for an invalid token', async () => {
    assert.equal(await post('/authenticate', { token: 'a.b.c' }), false);
  });

  it('returns true for a valid token', signedIn, async () => {
    const token = await post('/token', { clientId: username, clientSecret: password });
    assert.equal(await post('/authenticate', { token }), true);
  });
});
