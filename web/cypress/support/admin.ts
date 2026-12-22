/**
 * Custom Cypress commands used on the admin pages.
 * @author Andrew Jarombek
 * @since 5/9/2021
 */

Cypress.Commands.add('andyAdminMemberships', () => {
  cy.intercept('GET', '**/api/v2/users/groups/andy', { fixture: 'api/users/groups/get/andyAdmin.json' }).as(
    'userGroupsAndyRoute'
  );

  cy.intercept('GET', '**/api/v2/users/memberships/andy', { fixture: 'api/users/memberships/get/andyAdmin.json' }).as(
    'userMembershipsAndyAdminRoute'
  );
});
