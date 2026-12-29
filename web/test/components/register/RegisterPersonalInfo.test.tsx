/**
 * Unit tests for the first stage of the registration page, where new users enter their name and email.
 * @author Andrew Jarombek
 * @since 12/28/2026
 */

import React from 'react';
import { screen } from '@testing-library/react';
import Register from '../../../src/containers/Register';
import { answerWith, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click, currentPath, enter, inputStatus, renderPage } from '../../test-utils/formPages';

const EMAIL_IN_USE = 'A user already exists with this email.';

// The lookup answers with 400 when nobody uses the email.
const available = { status: 400 };

const enterPersonalInfo = ({ first = 'Andy', last = 'Jarombek', email = 'andy@example.com' } = {}): void => {
  enter('First Name', first);
  enter('Last Name', last);
  enter('Email', email);
};

const credentialsStage = (): Promise<HTMLElement> => screen.findByPlaceholderText('Activation Code');

describe('RegisterPersonalInfo', () => {
  setupApiStore();

  beforeEach(() => {
    renderPage(<Register />);
  });

  it('continues to the credentials with a name and an email that nobody uses', async () => {
    answerWith(available);
    enterPersonalInfo();
    click('Continue');

    expect(await credentialsStage()).toBeTruthy();
    expect(screen.queryByPlaceholderText('Email')).toBeNull();
  });

  it.each([
    ['first name', { first: '' }],
    ['last name', { last: '' }],
    ['email', { email: '' }]
  ])('cannot continue without a %s', (_field, missing) => {
    enterPersonalInfo();
    expect(button('Continue').disabled).toBe(false);

    enterPersonalInfo(missing);
    expect(button('Continue').disabled).toBe(true);
  });

  it.each(['andy', 'andy@example', 'andy@example.c', '@example.com', 'andy @example.com'])(
    'warns about the invalid email "%s"',
    (email) => {
      enterPersonalInfo({ email });
      expect(inputStatus('Email')).toBe('warning');
      expect(button('Continue').disabled).toBe(true);

      enterPersonalInfo();
      expect(inputStatus('Email')).toBe('none');
      expect(button('Continue').disabled).toBe(false);
    }
  );

  it('shows an error for an email that a user has, until another email is entered', async () => {
    answerWith({ status: 200, data: {} }, available);
    enterPersonalInfo();
    click('Continue');

    expect(await screen.findByText(EMAIL_IN_USE)).toBeTruthy();
    expect(inputStatus('Email')).toBe('failure');

    enter('Email', 'andy2@example.com');
    expect(screen.queryByText(EMAIL_IN_USE)).toBeNull();
    expect(inputStatus('Email')).toBe('none');

    click('Continue');
    expect(await credentialsStage()).toBeTruthy();
    expect(requests.map(({ url }) => url)).toEqual([
      'users/lookup/andy@example.com',
      'users/lookup/andy2@example.com'
    ]);
  });

  it.each([
    ['the server fails', [{ status: 500, data: { error: 'The database is down.' } }]],
    ['there is no connection', []]
  ])('shows an error when %s, and can try again', async (_reason, answers) => {
    answerWith(...answers);
    enterPersonalInfo();
    click('Continue');

    expect(await screen.findByText(/^An unexpected error occurred\./)).toBeTruthy();
    expect(inputStatus('Email')).toBe('none');

    answerWith(available);
    click('Continue');
    expect(await credentialsStage()).toBeTruthy();
  });

  it('shows an error for a second email that a user has', async () => {
    answerWith({ status: 200, data: {} });
    enterPersonalInfo();
    click('Continue');
    await screen.findByText(EMAIL_IN_USE);

    enter('Email', 'andy2@example.com');
    expect(screen.queryByText(EMAIL_IN_USE)).toBeNull();
    answerWith({ status: 200, data: {} });
    click('Continue');
    expect(await screen.findByText(EMAIL_IN_USE)).toBeTruthy();
  });

  it('waits for the answer before the user can continue again', async () => {
    answerWith({ status: 200, data: {} });
    enterPersonalInfo();
    click('Continue');
    expect(button('Continue').disabled).toBe(true);

    await screen.findByText(EMAIL_IN_USE);
    expect(button('Continue').disabled).toBe(false);
  });

  it('leads to the home page when the user exits', () => {
    click('Exit');
    expect(currentPath()).toBe('/');
  });
});
