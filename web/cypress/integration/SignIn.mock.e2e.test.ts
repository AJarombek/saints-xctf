/**
 * E2E tests written with Cypress for the sign in page.  These E2E tests used mocked API calls.
 * @author Andrew Jarombek
 * @since 3/18/2021
 */

describe('Sign In Mock E2E Tests', () => {
  beforeEach(() => {
    cy.visit('/signin');
    cy.clearLocalStorage(/user|token/);
    cy.mockAPI();
    cy.mockAuthAPI();
    cy.mockFnAPI();
  });

  it('shows errors for invalid sign in requests, navigates to the dashboard for a valid sign in', () => {
    // Invalid username and password
    cy.get('.sxctf-image-input input[name="username"]').type('invalid_username');
    cy.get('.sxctf-image-input input[name="password"]').type('invalid_password');

    cy.intercept('POST', '**/auth/token', { fixture: 'auth/token/invalid_user.json' }).as('invalidUserAuthTokenRoute');

    cy.get('.aj-contained-button').contains('Sign In').click();
    cy.wait('@invalidUserAuthTokenRoute');

    cy.get('p.errorStatus').should('contain.text', 'Invalid username and password combination.');
    cy.getDataCy('image-input-username').find('.status.failure').should('exist');
    cy.getDataCy('image-input-password').find('.status.failure').should('exist');

    // Valid username, invalid password
    cy.get('.sxctf-image-input input[name="username"]').clear().type('andy');
    cy.get('.aj-contained-button').contains('Sign In').click();
    cy.wait('@invalidUserAuthTokenRoute');

    cy.get('p.errorStatus').should('contain.text', 'Invalid username and password combination.');
    cy.getDataCy('image-input-username').find('.status.failure').should('exist');
    cy.getDataCy('image-input-password').find('.status.failure').should('exist');

    // Valid username and password

    cy.intercept('POST', '**/auth/token', { fixture: 'auth/token/andy.json' }).as('andyAuthTokenRoute');

    cy.env(['SXCTF_PASSWORD']).then(({ SXCTF_PASSWORD }) => cy.get('.sxctf-image-input input[name="password"]').clear().type(SXCTF_PASSWORD));
    cy.get('.aj-contained-button').contains('Sign In').click();
    cy.wait('@andyAuthTokenRoute');
    cy.wait('@userAndyRoute');

    cy.url().should('include', '/dashboard');
    cy.wait('@logFeedAllPageOneRoute');
    cy.wait('@userNotificationsAndyRoute');
    cy.wait('@userMembershipsAndyRoute');
    cy.wait('@userGroupsAndyRoute');
    cy.wait('@teamGroupsSaintsXCTFRoute');
    cy.wait('@teamGroupsSaintsXCTFAlumniRoute');
  });
});
