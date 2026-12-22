/**
 * Send a report email via an AWS Lambda function.
 * @author Andrew Jarombek
 * @since 4/24/2021
 */

const sendReportEmail = require('./email');

/**
 * Invoke an AWS function via the handler object.
 * @param event Information about the AWS Lambda function request.
 * @return {Promise<boolean>} True once the email is sent.
 */
exports.sendReportEmail = async (event) => {
    await sendReportEmail(event.firstName, event.lastName, event.report);
    return true;
};
