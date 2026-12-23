/**
 * Tests for the auth Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import {
  changeUserPassword,
  createActivationCode,
  createForgotPasswordCode,
  setUserFromStorage,
  signIn,
  signOut,
  validateForgotPasswordCode
} from '../../src/redux/modules/auth';
import {
  answerWith,
  dispatch,
  getState,
  requests,
  setupApiStore,
  testRequests,
  UNEXPECTED_ERROR
} from '../test-utils/apiStore';

const TOO_MANY_ATTEMPTS = 'Too many attempts. Wait a minute, then try again.';

describe('auth', () => {
  setupApiStore();

  testRequests([
    {
      name: 'createForgotPasswordCode',
      start: (id) => createForgotPasswordCode(`user${id}@example.com`),
      select: (state, id) => state.auth.createForgotPasswordCode[`user${id}@example.com`],
      data: { created: true }
    },
    {
      name: 'validateForgotPasswordCode',
      start: (id) => validateForgotPasswordCode(`code${id}`),
      select: (state, id) => state.auth.validateForgotPasswordCode[`code${id}`],
      data: { is_valid: true, username: 'andy' }
    },
    {
      name: 'createActivationCode',
      start: (id) => createActivationCode(`user${id}@example.com`, 1),
      select: (state, id) => state.auth.createActivationCode[`user${id}@example.com`],
      data: { emailed: true }
    },
    {
      name: 'changeUserPassword',
      start: () => changeUserPassword('andy', 'code', 'password'),
      select: (state) => state.auth.changePassword
    }
  ]);

  it('signs in', async () => {
    answerWith({ status: 201 }, { status: 200, data: { user: { username: 'andy', first: 'Andy' } } });
    const request = dispatch(signIn('andy', 'password'));
    expect(getState().auth.auth).toMatchObject({ isFetching: true, signedInUser: 'andy', status: 'PENDING' });
    expect(getState().auth.user.andy.user.isFetching).toBe(true);

    await request;
    expect(getState().auth.auth).toMatchObject({ isFetching: false, signedInUser: 'andy', status: 'SUCCESS' });
    expect(getState().auth.user.andy.user).toMatchObject({ isFetching: false, username: 'andy', first: 'Andy' });
  });

  it.each([
    ['a wrong password', [{ status: 400 }], 'INVALID USER'],
    ['too many attempts', [{ status: 429 }], 'TOO MANY ATTEMPTS'],
    ['an error', [{ status: 500 }], 'INTERNAL ERROR'],
    ['a user that is not found', [{ status: 201 }, { status: 500 }], 'INTERNAL ERROR'],
    ['no connection', [], 'INTERNAL ERROR'],
    ['a forbidden request', [{ status: 403 }], 'INTERNAL ERROR']
  ])('is not signed in after %s', async (_reason, answers, status) => {
    answerWith(...answers);
    await dispatch(signIn('andy', 'password'));

    expect(getState().auth.auth).toMatchObject({ isFetching: false, signedInUser: null, status });
    expect(getState().auth.user).toEqual({});
  });

  it('signs in with the stored user', () => {
    dispatch(setUserFromStorage({ username: 'andy', first: 'Andy' }));

    expect(getState().auth.auth).toMatchObject({ isFetching: false, signedInUser: 'andy', status: 'SUCCESS' });
    expect(getState().auth.user.andy.user).toMatchObject({ first: 'Andy', isFetching: false, didInvalidate: false });
  });

  it('clears the state when signing out', async () => {
    answerWith({ status: 200, data: { created: true, emailed: true, is_valid: true, password_updated: true } });
    await dispatch(createForgotPasswordCode('andy@example.com'));
    await dispatch(validateForgotPasswordCode('code'));
    await dispatch(createActivationCode('andy@example.com', 1));
    await dispatch(changeUserPassword('andy', 'code', 'password'));
    dispatch(setUserFromStorage({ username: 'andy' }));
    ['user', 'token', 'sessionRenewed'].forEach((key) => localStorage.setItem(key, '1'));

    // jsdom can't open the home page, which follows when the session is deleted.
    const error = jest.spyOn(console, 'error').mockImplementation();
    dispatch(signOut());

    expect(getState().auth).toEqual({
      auth: expect.objectContaining({ isFetching: false, signedInUser: null, status: 'SIGNED OUT' }),
      user: {},
      changePassword: {},
      createActivationCode: {},
      createForgotPasswordCode: {},
      validateForgotPasswordCode: {}
    });
    expect(localStorage).toHaveLength(0);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(requests[requests.length - 1]).toMatchObject({ method: 'delete', url: 'session' });
    error.mockRestore();
  });

  it('creates and validates a forgot password code', async () => {
    answerWith({ status: 201, data: { created: true } });
    expect(await dispatch(createForgotPasswordCode('andy@example.com'))).toEqual({ created: true });
    expect(getState().auth.createForgotPasswordCode['andy@example.com'].created).toBe(true);

    answerWith({ status: 200, data: { is_valid: true, username: 'andy' } });
    expect(await dispatch(validateForgotPasswordCode('code'))).toEqual({ isValid: true });
    expect(getState().auth.validateForgotPasswordCode.code).toMatchObject({ isValid: true, username: 'andy' });
  });

  it('changes a password', async () => {
    answerWith({ status: 200, data: { password_updated: true } });
    expect(await dispatch(changeUserPassword('andy', 'code', 'new'))).toEqual({ passwordUpdated: true });

    expect(requests).toEqual([
      {
        method: 'put',
        url: 'users/andy/change_password',
        data: { forgot_password_code: 'code', new_password: 'new' }
      }
    ]);
    expect(getState().auth.changePassword).toMatchObject({ changed: true, username: 'andy' });
  });

  it.each([
    ['createForgotPasswordCode', () => createForgotPasswordCode('andy@example.com')],
    ['validateForgotPasswordCode', () => validateForgotPasswordCode('code')],
    ['changeUserPassword', () => changeUserPassword('andy', 'code', 'new')]
  ])('%s returns its error', async (_name, start) => {
    expect(await dispatch(start())).toEqual({ error: UNEXPECTED_ERROR });

    answerWith({ status: 429 });
    expect(await dispatch(start())).toEqual({ error: TOO_MANY_ATTEMPTS });
  });

  it('creates an activation code', async () => {
    answerWith({ status: 201, data: { emailed: false } });
    expect(await dispatch(createActivationCode('andy@example.com', 1))).toEqual({ created: true, emailed: false });
    expect(requests[0].data).toEqual({ email: 'andy@example.com', group_id: 1 });

    answerWith({ status: 500 });
    expect(await dispatch(createActivationCode('andy@example.com', 1))).toEqual({ created: false, emailed: false });
    expect(getState().auth.createActivationCode['andy@example.com'].created).toBe(false);
  });
});
