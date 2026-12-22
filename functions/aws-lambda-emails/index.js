/**
 * Module to send an email using NodeMailer and Gmail.
 * @author Andrew Jarombek
 * @since 5/23/2020
 */

const fs = require('node:fs');
const { GetSecretValueCommand, SecretsManagerClient } = require('@aws-sdk/client-secrets-manager');
const nodemailer = require('nodemailer');

const secretsManager = new SecretsManagerClient({ region: 'us-east-1' });

const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * Configure and send an email.
 * @param subject The subject line of the email.
 * @param to Who the email is sent to.
 * @param attachments Email attachment files.
 * @param replacementValues Values for the {{template}} items in email.html, keyed by item name.
 * @return {Promise<void>} Resolves once Gmail accepts the email.
 */
async function send(subject, to, attachments = [], replacementValues = {}) {
    const html = fillTemplate(fs.readFileSync('./email.html', 'utf8'), replacementValues);

    const { SecretString } = await secretsManager.send(
        new GetSecretValueCommand({ SecretId: 'google-account-secret' })
    );

    const transport = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user: 'andrew@jarombek.com',
            pass: JSON.parse(SecretString).password
        }
    });

    await transport.sendMail({
        from: 'Andrew Jarombek<andrew@jarombek.com>',
        to,
        subject,
        html,
        attachments
    });

    console.info(`Sent email: ${subject}`);
}

/**
 * Fill in the {{template}} items of an HTML document.  Values are escaped, so they always show up as text.
 * @param html HTML document with {{template}} items.
 * @param replacementValues Values for the template items, keyed by item name.
 * @return {string} The HTML document to send.
 */
function fillTemplate(html, replacementValues) {
    return html.replace(/{{(\w+)}}/g, (item, name) =>
        name in replacementValues ? escapeHtml(replacementValues[name]) : item
    );
}

/**
 * Escape a value so that it can be placed in the text or a quoted attribute of an HTML document.
 * @param value The value to escape.
 * @return {string} The escaped value.
 */
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}

module.exports = send;
