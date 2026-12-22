/**
 * Send a forgot password email via an AWS Lambda function.
 * @author Andrew Jarombek
 * @since 5/24/2020
 */

const sendForgotPasswordEmail = require('./email');

/**
 * Invoke an AWS function via the handler object.
 * @param event Information about the AWS Lambda function request.
 * @return {Promise<boolean>} True once the email is sent.
 */
exports.sendForgotPasswordEmail = async (event) => {
    await sendForgotPasswordEmail(event.to, event.code, event.username, event.firstName, event.lastName);
    return true;
};
