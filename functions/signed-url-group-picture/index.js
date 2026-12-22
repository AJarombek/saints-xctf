/**
 * Get a signed URL for uploading a group picture to an AWS S3 bucket.
 * @author Andrew Jarombek
 * @since 8/19/2021
 */

const signUpload = require('aws-lambda-pictures');

exports.handler = async ({ groupId, contentType, username, token }) => {
    if (!(await isGroupAdmin(username, groupId, token))) {
        throw new Error('Only an admin of the group can change its picture.');
    }

    return signUpload('group', groupId, contentType);
};

/**
 * Check with the API whether a user is an admin of a group.
 * @param username Username from the user's verified token.
 * @param groupId Unique identifier of the group.
 * @param token The user's token.
 * @return {Promise<boolean>} True if the user is an accepted member and an admin of the group.
 */
async function isGroupAdmin(username, groupId, token) {
    const url = `${process.env.API_URL}/v2/users/memberships/${encodeURIComponent(username)}`;
    const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
        throw new Error(`Failed to look up group memberships: ${response.status}`);
    }

    const { memberships } = await response.json();

    return memberships
        .flatMap(({ groups }) => groups)
        .some((group) => group.group_id === groupId && group.status === 'accepted' && group.user === 'admin');
}
