// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./commands.d.ts" />

/**
 * Custom commands to use in Cypress tests.  https://on.cypress.io/custom-commands
 * @author Andrew Jarombek
 * @since 7/18/2020
 */

import 'cypress-file-upload';

import ImageInputStatusClass = Cypress.ImageInputStatusClass;

Cypress.Commands.add('setUserInLocalStorage', () => {
  localStorage.setItem('sessionRenewed', `${Date.now()}`);
  localStorage.setItem(
    'user',
    JSON.stringify({
      isFetching: false,
      didInvalidate: false,
      lastUpdated: 1596919187,
      activation_code: 'abc123',
      class_year: 2017,
      deleted: null,
      description: 'I sometimes like to run.',
      email: 'andrew@jarombek.com',
      favorite_event: 'Shakeout',
      first: 'Andy',
      last: 'Jarombek',
      last_signin: '2020-08-13 12:53:18',
      location: 'Riverside, CT',
      member_since: '2016-12-23',
      password: null,
      salt: null,
      subscribed: null,
      username: 'andy',
      week_start: 'monday'
    })
  );
});

Cypress.Commands.add('signIn', () => {
  // Cypress keeps the session cookie, so there's one sign in for all the tests in a file.
  cy.session('session', () => {
    cy.env(['SXCTF_PASSWORD']).then(({ SXCTF_PASSWORD }) => {
      cy.request('POST', '/api/v2/session', { username: 'andy', password: SXCTF_PASSWORD });
    });
  });
});

Cypress.Commands.add('imageInputValidationCheck', (inputName: string, status: ImageInputStatusClass) => {
  cy.getDataCy(`image-input-${inputName}`)
    .find('.status.none')
    .should(status === 'none' ? 'exist' : 'not.exist');
  cy.getDataCy(`image-input-${inputName}`)
    .find('.status.warning')
    .should(status === 'warning' ? 'exist' : 'not.exist');
  cy.getDataCy(`image-input-${inputName}`)
    .find('.status.failure')
    .should(status === 'failure' ? 'exist' : 'not.exist');
  cy.getDataCy(`image-input-${inputName}`)
    .find('.status.success')
    .should(status === 'success' ? 'exist' : 'not.exist');
});

Cypress.Commands.add('getDataCy', (value) => {
  return cy.get(`[data-cypress=${value}]`);
});

Cypress.Commands.add('getDataCyContains', (value, contains) => {
  return cy.get(`[data-cypress=${value}]:contains("${contains}")`);
});

Cypress.Commands.add('findDataCy', { prevSubject: true }, (subject, value) => {
  return cy.wrap(subject).find(`[data-cypress=${value}]`);
});

Cypress.Commands.add('getImageInput', (value) => {
  return cy.get(`.sxctf-image-input input[name="${value}"]`);
});
