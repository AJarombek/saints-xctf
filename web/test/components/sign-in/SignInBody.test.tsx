/**
 * Unit tests for the form of the sign in page.
 * @author Andrew Jarombek
 * @since 12/28/2026
 */

import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import SignIn from '../../../src/containers/SignIn';
import { answerWith, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click, currentPath, enter, inputStatus, renderPage } from '../../test-utils/formPages';

const USERNAME = 'Username or Email';
const INVALID_USER = 'Invalid username and password combination.';

const wrongCredentials = { status: 400, data: { error: INVALID_USER } };
const signedIn = [
  { status: 201, data: { signed_in: true, username: 'andy' } },
  { status: 200, data: { user: { username: 'andy' } } }
];

const inputStatuses = (): string[] => [USERNAME, 'Password'].map(inputStatus);

const enterCredentials = (): void => {
  enter(USERNAME, 'andy');
  enter('Password', 'password');
};

describe('SignInBody', () => {
  setupApiStore();

  beforeEach(() => {
    renderPage(<SignIn />, '/signin');
  });

  it('shows an error every time the credentials are wrong, and can sign in afterwards', async () => {
    answerWith(wrongCredentials);
    enterCredentials();

    for (let attempt = 0; attempt < 2; attempt++) {
      click('Sign In');
      expect(button('Sign In').disabled).toBe(true);
      expect(screen.queryByText(INVALID_USER)).toBeNull();

      expect(await screen.findByText(INVALID_USER)).toBeTruthy();
      expect(inputStatuses()).toEqual(['failure', 'failure']);
      await waitFor(() => expect(button('Sign In').disabled).toBe(false));
    }

    expect(currentPath()).toBe('/signin');

    answerWith(...signedIn);
    click('Sign In');
    await waitFor(() => expect(currentPath()).toBe('/dashboard'));
  });

  it.each([
    ['there were too many attempts', [{ status: 429 }], 'Too many attempts. Wait a minute, then try again.', 'none'],
    ['the server fails', [{ status: 500 }], /^An unexpected error occurred\./, 'failure'],
    ['there is no connection', [], /^An unexpected error occurred\./, 'failure']
  ])('shows an error when %s, and can sign in afterwards', async (_reason, answers, error, status) => {
    answerWith(...answers);
    enterCredentials();
    click('Sign In');

    expect(await screen.findByText(error)).toBeTruthy();
    expect(inputStatuses()).toEqual([status, status]);
    await waitFor(() => expect(button('Sign In').disabled).toBe(false));

    answerWith(...signedIn);
    click('Sign In');
    await waitFor(() => expect(currentPath()).toBe('/dashboard'));
  });

  it.each([
    ['username', 'Password'],
    ['password', USERNAME]
  ])('does not try to sign in without a %s', (_missing, input) => {
    enter(input, 'andy');
    click('Sign In');

    expect(requests).toEqual([]);
    expect(button('Sign In').disabled).toBe(false);
  });

  it('leads to the registration page', () => {
    click('Create Account');
    expect(currentPath()).toBe('/register');
  });
});
