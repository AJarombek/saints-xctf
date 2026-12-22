/**
 * Send an activation code email via an AWS Lambda function.
 * @author Andrew Jarombek
 * @since 1/26/2021
 */

const sendActivationCodeEmail = require('./email');

/**
 * Invoke an AWS function via the handler object.
 * @param event Information about the AWS Lambda function request.
 * @return {Promise<boolean>} True once the email is sent.
 */
exports.sendActivationCodeEmail = async (event) => {
    await sendActivationCodeEmail(event.email, event.code);
    return true;
};
