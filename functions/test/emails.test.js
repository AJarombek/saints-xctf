/**
 * Tests for the functions that send emails.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { afterEach, beforeEach, mock, test } = require('node:test');

const { SecretsManagerClient } = require('@aws-sdk/client-secrets-manager');
const nodemailer = require('nodemailer');

const functions = path.join(__dirname, '..');
let sent;

beforeEach(() => {
    sent = [];
    mock.method(SecretsManagerClient.prototype, 'send', async () => ({ SecretString: '{"password": "test"}' }));
    mock.method(nodemailer, 'createTransport', () => ({ sendMail: async (email) => sent.push(email) }));
    mock.method(console, 'info', () => {});
});

afterEach(() => {
    mock.restoreAll();
    process.chdir(functions);
});

/**
 * Invoke an email function in its own directory, like AWS Lambda does.
 */
async function invoke(directory, handler, event) {
    process.chdir(path.join(functions, directory));
    return require(path.join(functions, directory, 'sendEmailAWS.js'))[handler](event);
}

test('sends each email to the right person with its values filled in', async () => {
    const user = { to: 'user@example.com', username: 'user1', firstName: 'First', lastName: 'Last' };

    assert.equal(await invoke('forgot-password', 'sendForgotPasswordEmail', { ...user, code: 'CODE12' }), true);
    assert.equal(await invoke('welcome', 'sendWelcomeEmail', user), true);
    assert.equal(await invoke('send-activation', 'sendActivationCodeEmail', { email: user.to, code: 'CODE34' }), true);
    assert.equal(await invoke('report', 'sendReportEmail', { ...user, report: 'It works' }), true);

    assert.deepEqual(sent.slice(0, 3).map(({ to }) => to), Array(3).fill('user@example.com'));
    assert.match(sent[0].html, /CODE12/);
    assert.match(sent[0].html, /reset\?code=CODE12"/);
    assert.match(sent[1].html, /Hello First Last,/);
    assert.match(sent[2].html, /CODE34/);
    assert.match(sent[3].html, /It works/);

    for (const { html } of sent) {
        assert.doesNotMatch(html, /{{/);
    }
});

test('shows HTML in values as text', async () => {
    const report = '<a href="https://example.com">$& \'link\'</a>';
    await invoke('report', 'sendReportEmail', { firstName: '<b>First</b>', lastName: 'Last', report });

    assert.match(sent[0].html, /&lt;b&gt;First&lt;\/b&gt; Last Report/);
    assert.doesNotMatch(sent[0].html, /example\.com">/);
    assert.match(sent[0].html, /\$&amp;/);
});

test('fails when the email is not accepted', async () => {
    nodemailer.createTransport.mock.mockImplementation(() => ({
        sendMail: async () => {
            throw new Error('refused');
        }
    }));
    await assert.rejects(invoke('welcome', 'sendWelcomeEmail', { to: 'user@example.com' }), /refused/);
});

test('attaches files that exist', async () => {
    await invoke('welcome', 'sendWelcomeEmail', { to: 'user@example.com' });
    assert.ok(fs.existsSync(path.join(functions, 'welcome', sent[0].attachments[0].path)));
});
