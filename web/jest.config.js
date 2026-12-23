/**
 * Setup Jest for front-end React component unit tests.
 * @author Andrew Jarombek
 * @since 1/8/2020
 */

// The snapshots contain dates.
process.env.TZ ??= 'UTC';

module.exports = {
  displayName: 'client',
  testEnvironment: '<rootDir>/test/environment.js',
  testEnvironmentOptions: { url: 'http://localhost/' },
  roots: ['<rootDir>/test'],
  setupFilesAfterEnv: ['<rootDir>/test/setupTests.js'],
  // Only the date is fixed. Timers work as usual.
  fakeTimers: {
    enableGlobally: true,
    now: new Date('2026-12-15T12:00:00Z').getTime(),
    doNotFake: [
      'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
      'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval',
      'setTimeout', 'clearTimeout'
    ]
  },
  maxConcurrency: 5,
  moduleNameMapper: {
    '\\.(png|mp4)$': '<rootDir>/test/mocks/fileMock.js'
  },
  moduleFileExtensions: ['ts', 'tsx', 'js'],
  transform: {
    '^.+\\.(js|ts|tsx)$': 'babel-jest'
  },
  collectCoverage: true,
  collectCoverageFrom: ['src/**/*.js', 'src/**/*.ts', 'src/**/*.tsx'],
  coveragePathIgnorePatterns: ['src/index.tsx'],
  // These are the current levels. Raise them when coverage improves.
  coverageThreshold: {
    global: {
      branches: 55,
      functions: 69,
      lines: 71,
      statements: 71
    }
  },
};
