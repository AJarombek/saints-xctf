/**
 * Tests for the registration Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import { registerBack, registerCredentials, registerPersonalInfo } from '../../src/redux/modules/registration';
import {
  answerWith,
  dispatch,
  getState,
  requests,
  setupApiStore,
  testRequests,
  UNEXPECTED_ERROR
} from '../test-utils/apiStore';

// The lookup answers with 400 when nobody uses the email or username.
const available = { status: 400 };

const personalInfo = (): unknown => registerPersonalInfo('Andy', 'Jarombek', 'andy@example.com');
const credentials = (): unknown =>
  registerCredentials('Andy', 'Jarombek', 'andy@example.com', 'andy', 'password', 'ABC123');

describe('registration', () => {
  setupApiStore();

  testRequests([
    { name: 'registerPersonalInfo', start: personalInfo, select: (state) => state.registration },
    { name: 'registerCredentials', start: credentials, select: (state) => state.registration }
  ]);

  it('continues with an email that nobody uses', async () => {
    answerWith(available);
    await dispatch(personalInfo());

    expect(requests).toEqual([expect.objectContaining({ method: 'get', url: 'users/lookup/andy@example.com' })]);
    expect(getState().registration).toMatchObject({
      isFetching: false,
      valid: true,
      status: null,
      stage: 1,
      first: 'Andy',
      last: 'Jarombek',
      email: 'andy@example.com'
    });
  });

  it('stops for an email that a user has', async () => {
    answerWith({ status: 200, data: {} });
    await dispatch(personalInfo());

    expect(getState().registration).toMatchObject({
      isFetching: false,
      valid: false,
      status: 'USER ALREADY EXISTS',
      stage: 0
    });
  });

  it('creates the user', async () => {
    answerWith(available, { status: 201, data: {} });
    await dispatch(credentials());

    expect(requests).toEqual([
      expect.objectContaining({ method: 'get', url: 'users/lookup/andy' }),
      {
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
      }
    ]);
    expect(getState().registration).toMatchObject({ isFetching: false, valid: true, stage: 2, username: 'andy' });
    expect(getState().registration).not.toHaveProperty('password');
  });

  it('does not create a user with a username that is in use', async () => {
    answerWith({ status: 200, data: {} });
    await dispatch(credentials());

    expect(requests).toHaveLength(1);
    expect(getState().registration).toMatchObject({ valid: false, status: 'USERNAME ALREADY IN USE', stage: 1 });
  });

  it.each([
    [400, 'VALIDATION ERROR'],
    [409, 'VALIDATION ERROR'],
    [500, 'INTERNAL ERROR']
  ])('shows why the user was not created for the status %d', async (code, status) => {
    answerWith(available, { status: code, data: { error: 'The activation code is invalid.' } });
    await dispatch(credentials());

    expect(getState().registration).toMatchObject({
      isFetching: false,
      valid: false,
      status,
      serverError: 'The activation code is invalid.',
      stage: 1
    });
  });

  it('stops without a connection', async () => {
    await dispatch(personalInfo());
    expect(getState().registration).toMatchObject({ status: 'INTERNAL ERROR', serverError: UNEXPECTED_ERROR, stage: 0 });

    await dispatch(credentials());
    expect(getState().registration).toMatchObject({ status: 'INTERNAL ERROR', serverError: UNEXPECTED_ERROR, stage: 1 });
  });

  it('goes back to the first page with what was entered', async () => {
    answerWith(available);
    await dispatch(personalInfo());
    dispatch(registerBack());

    expect(getState().registration).toMatchObject({ isFetching: false, stage: 0, first: 'Andy' });
  });
});
