/**
 * Configuration for the Cypress end to end tests.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const { defineConfig } = require('cypress');
const codeCoverageTask = require('@cypress/code-coverage/task');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:8090',
    specPattern: 'cypress/integration/**/*.e2e.test.ts',
    supportFile: 'cypress/support/index.ts',
    setupNodeEvents(on, config) {
      codeCoverageTask(on, config);
      return config;
    }
  },
  // Set the password of the test user with the CYPRESS_SXCTF_PASSWORD environment variable.
  expose: {
    authUrl: 'http://localhost:5001'
  }
});
