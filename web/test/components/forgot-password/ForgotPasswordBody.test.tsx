/**
 * Unit tests for the page that sends a forgot password code.
 * @author Andrew Jarombek
 * @since 12/28/2026
 */

import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import ForgotPassword from '../../../src/containers/ForgotPassword';
import { answerWith, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click, currentPath, enter, inputStatus, renderPage } from '../../test-utils/formPages';

const INPUT = 'Email or Username';
const SENT = /^If there's an account with this email address or username, a forgot password code is on its way\./;

const created = { status: 201, data: { created: true } };

describe('ForgotPasswordBody', () => {
  setupApiStore();

  beforeEach(() => {
    renderPage(<ForgotPassword />, '/forgotpassword');
  });

  // The API gives this answer to an unknown email too, so the page can't tell whether there's an account.
  it('says that a code is sent if there is an account, for known and unknown emails', async () => {
    answerWith(created);
    enter(INPUT, 'unknown@example.com');
    click('Send');

    expect(await screen.findByText(SENT)).toBeTruthy();
    expect(screen.queryByPlaceholderText(INPUT)).toBeNull();
    expect(requests).toEqual([
      expect.objectContaining({ method: 'post', url: 'forgot_password/unknown@example.com' })
    ]);

    fireEvent.click(screen.getByText('Enter Code'));
    expect(currentPath()).toBe('/forgotpassword/reset');
  });

  it('cannot be sent without an email or username', () => {
    expect(button('Send').disabled).toBe(true);

    enter(INPUT, 'andy');
    expect(inputStatus(INPUT)).toBe('none');
    expect(button('Send').disabled).toBe(false);

    enter(INPUT, '');
    expect(inputStatus(INPUT)).toBe('warning');
    expect(button('Send').disabled).toBe(true);
  });

  it.each([
    ['the email fails', [{ status: 424, data: { error: 'Failed Dependency' } }], 'Failed Dependency'],
    [
      'there were too many attempts',
      [{ status: 429, data: { error: 'Too Many Requests' } }],
      'Too many attempts. Wait a minute, then try again.'
    ],
    ['there is no connection', [], 'An unexpected error occurred.'],
    [
      'no code is created',
      [{ status: 200, data: { created: false } }],
      'Failed to create a forgot password code.'
    ]
  ])('shows an error when %s, and can try again', async (_reason, answers, error) => {
    answerWith(...answers);
    enter(INPUT, 'andy');
    click('Send');
    expect(button('Sending...').disabled).toBe(true);

    expect(await screen.findByText(error)).toBeTruthy();
    expect(screen.queryByText(SENT)).toBeNull();

    answerWith(created);
    click('Send');
    expect(screen.queryByText(error)).toBeNull();
    expect(await screen.findByText(SENT)).toBeTruthy();
  });
});
