/**
 * Unit tests for the second stage of the registration page, where new users choose a username and password.
 * @author Andrew Jarombek
 * @since 12/28/2026
 */

import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import Register from '../../../src/containers/Register';
import { registerPersonalInfo } from '../../../src/redux/modules/registration';
import { answerWith, dispatch, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click, currentPath, enter, inputStatus, renderPage } from '../../test-utils/formPages';

const USERNAME_IN_USE = 'A user already exists with this username.';
const WRONG_CODE = 'The activation code is invalid or expired.';

const inputs = ['Username', 'Password', 'Confirm Password', 'Activation Code'];

// The lookup answers with 400 when nobody uses the username.
const available = { status: 400 };
const created = { status: 201, data: {} };

const enterCredentials = (): void => {
  enter('Username', 'andy');
  enter('Password', 'password');
  enter('Confirm Password', 'password');
  enter('Activation Code', 'ABC123');
};

const inputStatuses = (): string[] => inputs.map(inputStatus);
const registered = (): Promise<HTMLElement> => screen.findByText(/^You are registered!/);

describe('RegisterCredentials', () => {
  setupApiStore();

  beforeEach(async () => {
    answerWith(available);
    await dispatch(registerPersonalInfo('Andy', 'Jarombek', 'andy@example.com'));
    requests.length = 0;
    renderPage(<Register />);
  });

  it('registers the user with the name and email of the first stage', async () => {
    answerWith(available, created);
    enterCredentials();
    click('Register');

    expect(await registered()).toBeTruthy();
    expect(requests[1]).toEqual({
      method: 'post',
      url: 'users/',
      data: {
        username: 'andy',
        password: 'password',
        first: 'Andy',
        last: 'Jarombek',
        email: 'andy@example.com',
        activation_code: 'ABC123'
      }
    });
  });

  it.each([
    ['Username', '', 'an empty username'],
    ['Username', 'andy_j', 'a username with other characters than letters and numbers'],
    ['Password', 'passwor', 'a password that is too short'],
    ['Confirm Password', 'Password', 'passwords that do not match'],
    ['Activation Code', 'ABC12', 'an activation code that is too short']
  ])('warns at the input %s="%s" about %s', (input, value) => {
    enterCredentials();
    expect(inputStatuses()).toEqual(['none', 'none', 'none', 'none']);
    expect(button('Register').disabled).toBe(false);

    enter(input, value);
    expect(inputStatus(input)).toBe('warning');
    expect(button('Register').disabled).toBe(true);
  });

  it('leads to the sign in page once registered', async () => {
    answerWith(available, created);
    enterCredentials();
    click('Register');
    await registered();

    fireEvent.click(document.querySelector('[data-cypress="signInLink"]'));
    expect(currentPath()).toBe('/signin');
  });

  it('warns when the password is changed after it was confirmed', () => {
    enterCredentials();
    enter('Password', 'new_password');

    expect(inputStatuses()).toEqual(['none', 'none', 'warning', 'none']);
    expect(button('Register').disabled).toBe(true);

    enter('Confirm Password', 'new_password');
    expect(inputStatuses()).toEqual(['none', 'none', 'none', 'none']);
    expect(button('Register').disabled).toBe(false);
  });

  it('shows an error for a username that is taken, until another username is entered', async () => {
    answerWith({ status: 200, data: {} });
    enterCredentials();
    click('Register');

    expect(await screen.findByText(USERNAME_IN_USE)).toBeTruthy();
    expect(inputStatuses()).toEqual(['failure', 'none', 'none', 'none']);

    enter('Username', 'andy2');
    expect(screen.queryByText(USERNAME_IN_USE)).toBeNull();
    expect(inputStatus('Username')).toBe('none');

    answerWith(available, created);
    click('Register');
    expect(await registered()).toBeTruthy();
  });

  it('shows an error for a wrong activation code, until another code is entered', async () => {
    answerWith(available, { status: 400, data: { error: WRONG_CODE } });
    enterCredentials();
    click('Register');

    expect(await screen.findByText(WRONG_CODE)).toBeTruthy();
    expect(inputStatuses()).toEqual(['none', 'none', 'none', 'failure']);

    enter('Activation Code', 'DEF456');
    expect(screen.queryByText(WRONG_CODE)).toBeNull();
    expect(inputStatus('Activation Code')).toBe('none');

    answerWith(available, created);
    click('Register');
    expect(await registered()).toBeTruthy();
  });

  it.each([
    [400, 'Password must contain at least 8 characters.', ['none', 'failure', 'none', 'none']],
    [409, 'A user already exists with this username or email.', ['none', 'none', 'none', 'none']]
  ])("shows the server's reason when it answers with %d: %s", async (status, error, statuses) => {
    answerWith(available, { status, data: { error } });
    enterCredentials();
    click('Register');

    expect(await screen.findByText(error)).toBeTruthy();
    expect(inputStatuses()).toEqual(statuses);
  });

  it.each([
    ['the username lookup fails', [{ status: 500 }]],
    ['creating the user fails', [available, { status: 500, data: { error: 'The database is down.' } }]],
    ['there is no connection', []]
  ])('shows an error when %s, and can try again', async (_reason, answers) => {
    answerWith(...answers);
    enterCredentials();
    click('Register');
    expect(button('Register').disabled).toBe(true);

    expect(await screen.findByText(/^An unexpected error occurred\./)).toBeTruthy();
    expect(inputStatuses()).toEqual(['none', 'none', 'none', 'none']);

    answerWith(available, created);
    click('Register');
    expect(await registered()).toBeTruthy();
  });

  it('shows an error for a second username that is taken', async () => {
    answerWith({ status: 200, data: {} });
    enterCredentials();
    click('Register');
    await screen.findByText(USERNAME_IN_USE);

    enter('Username', 'andy2');
    answerWith({ status: 200, data: {} });
    click('Register');
    expect(await screen.findByText(USERNAME_IN_USE)).toBeTruthy();
  });

  it('shows an error for a second wrong activation code', async () => {
    const answers = [available, { status: 400, data: { error: WRONG_CODE } }];
    answerWith(...answers);
    enterCredentials();
    click('Register');
    await screen.findByText(WRONG_CODE);

    enter('Activation Code', 'DEF456');
    answerWith(...answers);
    click('Register');
    expect(await screen.findByText(WRONG_CODE)).toBeTruthy();
  });

  it('goes back to the first stage with what was entered', async () => {
    click('Back');

    const email = await screen.findByPlaceholderText<HTMLInputElement>('Email');
    expect(email.value).toBe('andy@example.com');
    expect(screen.getByPlaceholderText<HTMLInputElement>('First Name').value).toBe('Andy');
    expect(screen.getByPlaceholderText<HTMLInputElement>('Last Name').value).toBe('Jarombek');
    expect(button('Continue').disabled).toBe(false);
  });

  it('goes back to the first stage', async () => {
    click('Back');
    expect(await screen.findByPlaceholderText('Email')).toBeTruthy();
  });
});
