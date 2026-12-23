// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./api.d.ts" />

/**
 * Custom commands for the API to use in Cypress tests.
 * @author Andrew Jarombek
 * @since 10/18/2020
 */

/**
 * Mock the api.saintsxctf.com calls made from the UI.
 */
Cypress.Commands.add('mockAPI', () => {
  cy.mockActivationCodeAPI();
  cy.mockForgotPasswordAPI();
  cy.mockForgotPasswordValidateAPI();
  cy.mockGroupAPI();
  cy.mockGroupLeaderboardAPI();
  cy.mockGroupMembersAPI();
  cy.mockGroupStatisticsAPI();
  cy.mockGroupTeamAPI();
  cy.mockLogAPI();
  cy.mockLogFeedAPI();
  cy.mockTeamGroupsAPI();
  cy.mockTeamSearchAPI();
  cy.mockUserChangePasswordAPI();
  cy.mockUserFlairAPI();
  cy.mockUserGroupsAPI();
  cy.mockUserLookupAPI();
  cy.mockUserMembershipsAPI();
  cy.mockUserNotificationsAPI();
  cy.mockUserStatisticsAPI();
  cy.mockUserAPI();
});

Cypress.Commands.add('mockActivationCodeAPI', () => {
  cy.intercept('POST', '**/api/v2/activation_code/', { fixture: 'api/activationCode/post/newCode.json' }).as(
    'activationCodePostRoute'
  );

  // I hope you have a wonderful weekend.  By body still isn't too happy with me, I've pushed back my second vaccine
  // appointment twice now.  Hopefully I can rest up and be ready to get it Wednesday as scheduled.
});

Cypress.Commands.add('mockForgotPasswordAPI', () => {
  cy.intercept('POST', '**/api/v2/forgot_password/andrew@jarombek.com', {
    fixture: 'api/forgotPassword/post/andy.json'
  }).as('forgotPasswordPostAndyRoute');
});

Cypress.Commands.add('mockForgotPasswordValidateAPI', () => {
  cy.intercept('GET', '**/api/v2/forgot_password/validate/80un02', {
    fixture: 'api/forgotPassword/validate/get/80un02.json'
  }).as('forgotPasswordValidate80un02Route');

  cy.intercept('GET', '**/api/v2/forgot_password/validate/invalid', {
    statusCode: 400,
    fixture: 'api/forgotPassword/validate/get/invalid.json'
  }).as('forgotPasswordValidateInvalidRoute');
});

Cypress.Commands.add('mockGroupAPI', () => {
  cy.intercept('GET', '**/api/v2/groups/1', { fixture: 'api/groups/get/alumni.json' }).as('groupAlumniRoute');

  cy.intercept('PUT', '**/api/v2/groups/1', { fixture: 'api/groups/put/alumni.json' }).as('groupAlumniPutRoute');
});

Cypress.Commands.add('mockGroupLeaderboardAPI', () => {
  cy.intercept('GET', '**/api/v2/groups/leaderboard/1', { fixture: 'api/groups/leaderboard/get/alumni.json' }).as(
    'groupAlumniLeaderboardRoute'
  );

  cy.intercept('GET', '**/api/v2/groups/leaderboard/1/year', {
    fixture: 'api/groups/leaderboard/get/alumniPastYear.json'
  }).as('groupAlumniPastYearLeaderboardRoute');

  cy.intercept('GET', '**/api/v2/groups/leaderboard/1/month', {
    fixture: 'api/groups/leaderboard/get/alumniPastMonth.json'
  }).as('groupAlumniPastMonthLeaderboardRoute');

  cy.intercept('GET', '**/api/v2/groups/leaderboard/1/week', {
    fixture: 'api/groups/leaderboard/get/alumniPastWeek.json'
  }).as('groupAlumniPastWeekLeaderboardRoute');
});

Cypress.Commands.add('mockGroupMembersAPI', () => {

  cy.intercept('GET', '**/api/v2/groups/members/1', { fixture: 'api/groups/members/get/alumni.json' }).as(
    'groupAlumniMembersRoute'
  );

  cy.intercept('PUT', '**/api/v2/groups/members/1/andy', { fixture: 'api/groups/members/put/andy.json' }).as(
    'groupAlumniUpdateAndyRoute'
  );

  cy.intercept('PUT', '**/api/v2/groups/members/1/Tom', { fixture: 'api/groups/members/put/Tom.json' }).as(
    'groupAlumniUpdateTomRoute'
  );

  cy.intercept('DELETE', '**/api/v2/groups/members/1/andy', { fixture: 'api/groups/members/delete/andy.json' }).as(
    'groupAlumniDeleteAndyRoute'
  );

  cy.intercept('DELETE', '**/api/v2/groups/members/1/Tom', { fixture: 'api/groups/members/delete/tom.json' }).as(
    'groupAlumniDeleteTomRoute'
  );
});

Cypress.Commands.add('mockGroupStatisticsAPI', () => {
  cy.intercept('GET', '**/api/v2/groups/statistics/1', { fixture: 'api/groups/statistics/get/alumni.json' }).as(
    'groupAlumniStatisticsRoute'
  );
});

Cypress.Commands.add('mockGroupTeamAPI', () => {
  cy.intercept('GET', '**/api/v2/groups/team/1', { fixture: 'api/groups/team/get/alumni.json' }).as(
    'groupAlumniTeamRoute'
  );
});

Cypress.Commands.add('mockLogAPI', () => {
  cy.intercept('GET', '**/api/v2/logs/1', { fixture: 'api/logs/get/log1.json' }).as('logGet1Route');

  cy.intercept('GET', '**/api/v2/logs/3', { fixture: 'api/logs/get/log3.json' }).as('logGet3Route');

  cy.intercept('DELETE', '**/api/v2/logs/*', { fixture: 'api/logs/delete/success.json' }).as('logDeleteSuccessRoute');
});

Cypress.Commands.add('mockLogFeedAPI', () => {
  cy.intercept('GET', '**/api/v2/log_feed/all/all/10/0', { fixture: 'api/logFeed/get/allPageOne.json' }).as(
    'logFeedAllPageOneRoute'
  );

  cy.intercept('GET', '**/api/v2/log_feed/group/1/10/0', { fixture: 'api/logFeed/get/groupAlumniPageOne.json' }).as(
    'logFeedGroupAlumniPageOneRoute'
  );

  cy.intercept('GET', '**/api/v2/log_feed/user/andy/10/0', { fixture: 'api/logFeed/get/userAndyPageOne.json' }).as(
    'logFeedUserAndyPageOneRoute'
  );

  cy.intercept('GET', '**/api/v2/log_feed/user/andy/10/20', { fixture: 'api/logFeed/get/userAndyPageThree.json' }).as(
    'logFeedUserAndyPageThreeRoute'
  );

  cy.intercept('GET', '**/api/v2/log_feed/user/andy/10/40', { fixture: 'api/logFeed/get/userAndyPageFive.json' }).as(
    'logFeedUserAndyPageFiveRoute'
  );
});

Cypress.Commands.add('mockTeamGroupsAPI', () => {
  cy.intercept('GET', '**/api/v2/teams/groups/saintsxctf', { fixture: 'api/teams/groups/get/saintsxctf.json' }).as(
    'teamGroupsSaintsXCTFRoute'
  );

  cy.intercept('GET', '**/api/v2/teams/groups/saintsxctf_alumni', {
    fixture: 'api/teams/groups/get/saintsxctf_alumni.json'
  }).as('teamGroupsSaintsXCTFAlumniRoute');
});

Cypress.Commands.add('mockTeamSearchAPI', () => {
  cy.intercept('GET', '**/api/v2/teams/search/A/6', { fixture: 'api/teams/search/get/a.json' }).as('teamSearchARoute');

  cy.intercept('GET', '**/api/v2/teams/search/An/6', { fixture: 'api/teams/search/get/an.json' }).as(
    'teamSearchAnRoute'
  );

  cy.intercept('GET', '**/api/v2/teams/search/And/6', { fixture: 'api/teams/search/get/and.json' }).as(
    'teamSearchAndRoute'
  );

  cy.intercept('GET', '**/api/v2/teams/search/Andy/6', { fixture: 'api/teams/search/get/andy.json' }).as(
    'teamSearchAndyRoute'
  );
});

Cypress.Commands.add('mockUserAPI', () => {
  cy.intercept('GET', '**/api/v2/users/andy', { fixture: 'api/users/get/andy.json' }).as('userAndyRoute');

  cy.intercept('POST', '**/api/v2/users/', {
    statusCode: 400,
    fixture: 'api/users/post/invalidActivationCode.json'
  }).as('userPostInvalidActivationCodeRoute');

  cy.intercept('PUT', '**/api/v2/users/andy', { fixture: 'api/users/put/andy.json' }).as('updateUserAndyRoute');
});

Cypress.Commands.add('mockUserChangePasswordAPI', () => {
  cy.intercept('PUT', '**/api/v2/users/andy/change_password', { fixture: 'api/users/changePassword/get/andy.json' }).as(
    'userChangePasswordAndyRoute'
  );
});

Cypress.Commands.add('mockUserFlairAPI', () => {
  cy.intercept('GET', '**/api/v2/users/flair/andy', { fixture: 'api/users/flair/get/andy.json' }).as(
    'userFlairAndyRoute'
  );
});

Cypress.Commands.add('mockUserGroupsAPI', () => {

  cy.intercept('GET', '**/api/v2/users/groups/andy', { fixture: 'api/users/groups/get/andy.json' }).as(
    'userGroupsAndyRoute'
  );
});

Cypress.Commands.add('mockUserLookupAPI', () => {
  cy.intercept('GET', '**/api/v2/users/lookup/andrew@jarombek.com', {
    fixture: 'api/users/lookup/get/andyEmail.json'
  }).as('userLookupAndyEmailRoute');

  cy.intercept('GET', '**/api/v2/users/lookup/andy', { fixture: 'api/users/lookup/get/andyUser.json' }).as(
    'userLookupAndyUserRoute'
  );

  cy.intercept('GET', '**/api/v2/users/lookup/saintsxctf@jarombek.com', {
    statusCode: 400,
    fixture: 'api/users/lookup/get/unusedEmail.json'
  }).as('userLookupUnusedEmailRoute');

  cy.intercept('GET', '**/api/v2/users/lookup/unusedUsername', {
    statusCode: 400,
    fixture: 'api/users/lookup/get/unusedUser.json'
  }).as('userLookupUnusedUserRoute');
});

Cypress.Commands.add('mockUserMembershipsAPI', () => {

  cy.intercept('GET', '**/api/v2/users/memberships/andy', { fixture: 'api/users/memberships/get/andy.json' }).as(
    'userMembershipsAndyRoute'
  );

  cy.intercept('PUT', '**/api/v2/users/memberships/andy', {
    fixture: 'api/users/memberships/put/joinXCAlumniGroup.json'
  }).as('userMembershipsJoinXCAlumniGroupRoute');
});

Cypress.Commands.add('mockUserNotificationsAPI', () => {
  cy.intercept('GET', '**/api/v2/users/notifications/andy', { fixture: 'api/users/notifications/get/andy.json' }).as(
    'userNotificationsAndyRoute'
  );
});

Cypress.Commands.add('mockUserStatisticsAPI', () => {
  cy.intercept('GET', '**/api/v2/users/statistics/andy', { fixture: 'api/users/statistics/get/andy.json' }).as(
    'userStatisticsAndyRoute'
  );
});

/**
 * Mock the API calls that sign in, renew the session and sign out.
 */
Cypress.Commands.add('mockSessionAPI', () => {
  cy.intercept('POST', '**/api/v2/session', { statusCode: 201, fixture: 'api/session/post/andy.json' }).as('andySessionRoute');
  cy.intercept('DELETE', '**/api/v2/session', { statusCode: 204 }).as('signOutRoute');
});

/**
 * Mock the fn.saintsxctf.com calls made from the UI.
 */
Cypress.Commands.add('mockFnAPI', () => {
  cy.mockUassetUserFnAPI();
  cy.mockUassetGroupFnAPI();
});

Cypress.Commands.add('mockUassetUserFnAPI', () => {
  cy.intercept('PUT', '**/s3/uasset.saintsxctf.com/profile/**', { statusCode: 200 }).as('userPictureUploadRoute');
  cy.intercept('POST', '**/fn/uasset/signed-url/user', { fixture: 'fn/uasset/user/success.json' }).as('uassetUserSuccessFnRoute');
});

Cypress.Commands.add('mockUassetGroupFnAPI', () => {
  cy.intercept('PUT', '**/s3/uasset.saintsxctf.com/group/**', { statusCode: 200 }).as('groupPictureUploadRoute');
  cy.intercept('POST', '**/fn/uasset/signed-url/group', { fixture: 'fn/uasset/group/success.json' }).as(
    'uassetGroupSuccessFnRoute'
  );
});
