/**
 * Unit tests for the page that changes a forgotten password with a code.
 * @author Andrew Jarombek
 * @since 12/28/2026
 */

import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import ForgotPasswordReset from '../../../src/containers/ForgotPasswordReset';
import { answerWith, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click, currentPath, enter, inputStatus, renderPage } from '../../test-utils/formPages';

const CODE = 'Verification Code';
const SUCCESS = 'Your password was successfully changed.';

const validCode = { status: 200, data: { is_valid: true, username: 'andy' } };
// The API doesn't tell codes that never existed from expired ones.
const invalidCode = { status: 400, data: { is_valid: false, username: null as string } };

const renderReset = (search = ''): void => renderPage(<ForgotPasswordReset />, `/forgotpassword/reset${search}`);
const passwordForm = (): Promise<HTMLElement> => screen.findByPlaceholderText('Confirm Password');

const enterPasswords = (password: string, confirmPassword = password): void => {
  enter('Password', password);
  enter('Confirm Password', confirmPassword);
};

describe('ForgotPasswordResetBody', () => {
  setupApiStore();

  describe('without a code in the URL', () => {
    it('rejects an invalid or expired code, and accepts a valid one afterwards', async () => {
      renderReset();
      answerWith(invalidCode, validCode);
      enter(CODE, 'expired1');
      click('Submit');

      await waitFor(() => expect(inputStatus(CODE)).toBe('failure'));
      expect(screen.queryByPlaceholderText('Password')).toBeNull();

      enter(CODE, 'abcd1234');
      expect(inputStatus(CODE)).toBe('none');
      click('Submit');

      expect(await passwordForm()).toBeTruthy();
      expect(requests.map(({ url }) => url)).toEqual([
        'forgot_password/validate/expired1',
        'forgot_password/validate/abcd1234'
      ]);
    });

    it.each([
      ['too many attempts', { status: 429 }, 'Too many attempts. Wait a minute, then try again.'],
      ['an invalid or expired code', invalidCode, 'This verification code is invalid or expired.'],
      ['an error from the API', { status: 500, data: { error: 'The database is down.' } }, 'The database is down.']
    ])('says why a code could not be checked: %s', async (_reason, answer, message) => {
      renderReset();
      answerWith(answer);
      enter(CODE, 'abcd1234');
      click('Submit');

      expect(await screen.findByText(message)).toBeTruthy();
      enter(CODE, 'abcd1235');
      expect(screen.queryByText(message)).toBeNull();
    });

    it('goes to the home page when cancelled', () => {
      renderReset();
      click('Cancel');
      expect(currentPath()).toBe('/');
    });

    it('warns when the code is removed', () => {
      renderReset();
      enter(CODE, 'abcd1234');
      expect(inputStatus(CODE)).toBe('none');

      enter(CODE, '');
      expect(inputStatus(CODE)).toBe('warning');
    });
  });

  it('shows that a link with an invalid or expired code no longer works', async () => {
    answerWith(invalidCode);
    renderReset('?code=expired1');

    expect(await screen.findByText('The requested page is invalid or no longer exists.')).toBeTruthy();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(screen.queryByPlaceholderText('Password')).toBeNull();
  });

  describe('with a valid code in the URL', () => {
    beforeEach(async () => {
      answerWith(validCode);
      renderReset('?code=abcd1234');
      await passwordForm();
      requests.length = 0;
    });

    it('goes to the home page without changing the password when cancelled', async () => {
      click('Cancel');
      expect(currentPath()).toBe('/');
      expect(requests).toHaveLength(0);
    });

    it('changes the password, and leads to the sign in page', async () => {
      answerWith({ status: 200, data: { password_updated: true } });
      enterPasswords('new_password');
      click('Change Password');

      expect(await screen.findByText(SUCCESS)).toBeTruthy();
      expect(screen.queryByPlaceholderText('Password')).toBeNull();
      expect(requests).toEqual([
        {
          method: 'put',
          url: 'users/andy/change_password',
          data: { forgot_password_code: 'abcd1234', new_password: 'new_password' }
        }
      ]);

      fireEvent.click(screen.getByText(SUCCESS).nextElementSibling);
      expect(currentPath()).toBe('/signin');
    });

    it.each([
      ['passwords that do not match', 'new_password', 'new_passwor', ['none', 'warning']],
      ['a password that is too short', 'passwor', 'passwor', ['warning', 'none']]
    ])('warns about %s', (_problem, password, confirmPassword, statuses) => {
      enterPasswords(password, confirmPassword);
      expect(['Password', 'Confirm Password'].map(inputStatus)).toEqual(statuses);
      expect(button('Change Password').disabled).toBe(true);

      enterPasswords('new_password');
      expect(['Password', 'Confirm Password'].map(inputStatus)).toEqual(['none', 'none']);
      expect(button('Change Password').disabled).toBe(false);
    });

    it.each([
      [
        'the code expired in the meantime',
        [{ status: 400, data: { error: 'This forgot password code is invalid.' } }],
        'This forgot password code is invalid.'
      ],
      ['there were too many attempts', [{ status: 429 }], 'Too many attempts. Wait a minute, then try again.'],
      ['there is no connection', [], 'An unexpected error occurred.']
    ])('shows an error when %s, and can try again', async (_reason, answers, error) => {
      answerWith(...answers);
      enterPasswords('new_password');
      click('Change Password');
      expect(button('Change Password').disabled).toBe(true);

      expect(await screen.findByText(error)).toBeTruthy();
      expect(screen.queryByText(SUCCESS)).toBeNull();

      enterPasswords('other_password');
      expect(screen.queryByText(error)).toBeNull();

      answerWith({ status: 200, data: { password_updated: true } });
      click('Change Password');
      expect(await screen.findByText(SUCCESS)).toBeTruthy();
    });
  });
});
