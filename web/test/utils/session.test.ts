/**
 * Tests for signing in, renewing the session and signing out.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

import { AxiosHeaders, AxiosRequestConfig, AxiosResponse, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Store } from 'redux';
import { api, interceptor } from '../../src/datasources/apiRequest';
import { signIn, SIGNOUT } from '../../src/redux/modules/auth';
import { renewSession } from '../../src/utils/session';

const DAY = 24 * 60 * 60 * 1000;
const dispatch = jest.fn();
const requests: { method: string; url: string; authorization: unknown; data: unknown }[] = [];
let status: number;

const adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  const { method, url, headers, data } = config;
  requests.push({ method, url, authorization: headers.get('Authorization') ?? undefined, data });

  const response = { status, statusText: '', headers: new AxiosHeaders(), config, data: { user: { username: 'andy' } } };

  if (status >= 400) {
    throw new AxiosError('failed', undefined, config as InternalAxiosRequestConfig & AxiosRequestConfig, null, response);
  }

  return response;
};

describe('session', () => {
  beforeAll(() => {
    interceptor({ dispatch } as unknown as Store);
    api.defaults.adapter = adapter;
  });

  beforeEach(() => {
    localStorage.clear();
    dispatch.mockClear();
    requests.length = 0;
    status = 201;
  });

  it('signs in without keeping a token', async () => {
    localStorage.setItem('token', '');
    await signIn('andy', 'password')(dispatch, undefined, undefined);

    expect(requests[0]).toMatchObject({ method: 'post', url: 'session', authorization: undefined });
    expect(requests[1]).toMatchObject({ method: 'get', url: 'users/andy', authorization: undefined });
    expect(dispatch).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'SUCCESS' }));
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('shows that the username or password is wrong', async () => {
    status = 400;
    await signIn('andy', 'wrong')(dispatch, undefined, undefined);

    expect(requests).toHaveLength(1);
    expect(dispatch).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'INVALID USER' }));
  });

  it('moves a token from an earlier version to the cookie', async () => {
    localStorage.setItem('user', '{}');
    localStorage.setItem('token', 'a.b.c');
    localStorage.setItem('sessionRenewed', `${Date.now()}`);
    await renewSession();

    expect(requests).toEqual([expect.objectContaining({ url: 'session', authorization: 'Bearer a.b.c' })]);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBe('{}');
  });

  it('keeps the token if the renewal fails', async () => {
    status = 500;
    localStorage.setItem('user', '{}');
    localStorage.setItem('token', 'a.b.c');
    await renewSession();

    expect(localStorage.getItem('token')).toBe('a.b.c');
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('renews the session once a day', async () => {
    localStorage.setItem('user', '{}');
    localStorage.setItem('sessionRenewed', `${Date.now() - DAY}`);
    await renewSession();
    await renewSession();

    expect(requests).toHaveLength(1);
  });

  it('does nothing for visitors', async () => {
    await renewSession();
    expect(requests).toHaveLength(0);
  });

  it.each([401, 403])('signs out for the status %d', async (code) => {
    status = code;
    localStorage.setItem('user', '{}');
    await renewSession();

    expect(dispatch).toHaveBeenCalledWith({ type: SIGNOUT });
    expect(localStorage.getItem('user')).toBeNull();
    expect(localStorage.getItem('sessionRenewed')).toBeNull();
  });
});
