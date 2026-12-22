/**
 * The jsdom test environment, with the web APIs that browsers and Node.js have but jsdom doesn't.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const { TestEnvironment } = require('jest-environment-jsdom');

module.exports = class extends TestEnvironment {
  async setup() {
    await super.setup();
    Object.assign(this.global, { AbortController, AbortSignal, Headers, Request, Response, TextDecoder, TextEncoder, fetch });
    Object.defineProperty(this.global, 'crypto', { value: crypto });
    this.global.scrollTo = () => undefined;
  }
};
