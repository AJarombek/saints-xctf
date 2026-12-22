/**
 * Send a welcome email via an AWS Lambda function.
 * @author Andrew Jarombek
 * @since 1/31/2021
 */

const sendWelcomeEmail = require('./email');

/**
 * Invoke an AWS function via the handler object.
 * @param event Information about the AWS Lambda function request.
 * @return {Promise<boolean>} True once the email is sent.
 */
exports.sendWelcomeEmail = async (event) => {
    await sendWelcomeEmail(event.to, event.firstName, event.lastName, event.username);
    return true;
};
