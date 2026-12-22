/**
 * Setup for the tests.  This file is identified as Jest test framework config in jest.config.js.
 * @author Andrew Jarombek
 * @since 1/8/2020
 */

import { toMatchImageSnapshot } from 'jest-image-snapshot';

// React only warns about updates outside of act() when it knows that this is a test.
global.IS_REACT_ACT_ENVIRONMENT = true;

expect.extend({ toMatchImageSnapshot });
