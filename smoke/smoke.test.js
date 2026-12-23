/**
 * Smoke tests for the deployed website and API.  They only read public pages, and never sign in.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

const assert = require('node:assert/strict');
const { before, describe, test } = require('node:test');
const { setTimeout: sleep } = require('node:timers/promises');

const WEBSITE_URL = process.env.WEBSITE_URL ?? 'https://saintsxctf.com';
const API_URL = process.env.API_URL ?? 'https://api.saintsxctf.com';

const ATTEMPTS = 3;
const TIMEOUT = 10_000;
const RETRY_DELAY = 2_000;

/**
 * Make a GET request.  Network errors and timeouts are tried again, but every response counts, also one with an error
 * status.  Redirects aren't followed.
 */
async function get(url) {
    for (let attempt = 1; ; attempt++) {
        try {
            const response = await fetch(url, {
                headers: { 'User-Agent': 'smoke-test' },
                redirect: 'manual',
                signal: AbortSignal.timeout(TIMEOUT)
            });

            return { url, status: response.status, headers: response.headers, body: await response.text() };
        } catch (error) {
            if (attempt === ATTEMPTS) {
                throw new Error(`No response from ${url}`, { cause: error });
            }

            await sleep(RETRY_DELAY);
        }
    }
}

function assertStatus({ url, status }, expected) {
    assert.equal(status, expected, `${url} returned ${status} instead of ${expected}`);
}

/**
 * Check that a response is the page that the React application starts in.
 */
function assertApp(response) {
    assertStatus(response, 200);
    assert.match(response.headers.get('content-type') ?? '', /^text\/html/);
    assert.match(response.body, /<div id="?react-container"?>/);
    assert.notEqual(getScripts(response).length, 0, `${response.url} has no scripts`);
}

/**
 * Get the addresses of the scripts in a page.  Production builds leave out the quotes around attributes.
 */
function getScripts({ url, body }) {
    return [...body.matchAll(/<script\b[^>]*?\ssrc="?([^"\s>]+)/g)].map(([, src]) => new URL(src, url).href);
}

function assertJson(response, status, expected) {
    assertStatus(response, status);
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/);
    assert.partialDeepStrictEqual(JSON.parse(response.body), expected);
}

describe('website', () => {
    let home;

    before(async () => {
        home = await get(`${WEBSITE_URL}/`);
    });

    test('returns the app', () => {
        assertApp(home);
    });

    test('loads its scripts', async () => {
        const scripts = getScripts(home);
        assert.notEqual(scripts.length, 0, 'The website has no scripts');

        for (const url of scripts) {
            const script = await get(url);
            assertStatus(script, 200);

            // The website answers with its page instead of a 404 when a file is missing.
            assert.match(script.headers.get('content-type') ?? '', /javascript/, `${url} isn't a script`);

            // The build moves all styles to styles.css, so styles.js is always empty.
            if (new URL(url).pathname !== '/styles.js') {
                assert.notEqual(script.body.trim(), '', `${url} is empty`);
            }
        }
    });

    test('returns the app for the address of a page', async () => {
        assertApp(await get(`${WEBSITE_URL}/signin`));
    });

    test('sends its security headers', () => {
        assertStatus(home, 200);
        assert.match(home.headers.get('strict-transport-security') ?? '', /^max-age=[1-9]\d*/);
        assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(home.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    });

    test('only allows its own scripts, and no other website to frame it', () => {
        const policy = home.headers.get('content-security-policy') ?? '';
        const directives = Object.fromEntries(
            policy.split(';').map((directive) => {
                const [name, ...sources] = directive.trim().split(/\s+/);
                return [name, sources.join(' ')];
            })
        );

        assert.equal(directives['default-src'], "'self'");
        assert.equal(directives['script-src'], "'self' https://saintsxctf.com");
        assert.equal(directives['object-src'], "'none'");
        assert.equal(directives['base-uri'], "'none'");
        assert.equal(directives['form-action'], "'self'");
        assert.equal(directives['frame-ancestors'], "'none'");
    });
});

for (const [name, url] of [
    ['API', API_URL],
    ['API through the website', `${WEBSITE_URL}/api`]
]) {
    describe(name, () => {
        test('describes itself', async () => {
            assertJson(await get(`${url}/`), 200, {
                self_link: '/',
                api_name: 'saints-xctf-api',
                versions_link: '/versions'
            });
        });

        test('describes its latest version', async () => {
            assertJson(await get(`${url}/v2`), 200, { self: '/v2', version: 2, latest: true, links: '/v2/links' });
        });

        test('refuses to list users without a token', async () => {
            assertJson(await get(`${url}/v2/users`), 401, { error_description: 'Unauthorized' });
        });
    });
}
