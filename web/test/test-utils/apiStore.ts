/**
 * A real Redux store with a fake API, for tests of the Redux modules and the components that use them.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import { AxiosError, AxiosHeaders, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { Action, applyMiddleware, legacy_createStore as createStore, Store } from 'redux';
import { thunk } from 'redux-thunk';
import { api, interceptor } from '../../src/datasources/apiRequest';
import { fn } from '../../src/datasources/fnRequest';
import { s3 } from '../../src/datasources/s3Request';
import reducer from '../../src/redux/modules/reducers';
import { Meta, RootState } from '../../src/redux/types';

type Answer = { status: number; data?: unknown };

export const UNEXPECTED_ERROR = 'An unexpected error occurred.';
export const requests: { method: string; url: string; data?: unknown }[] = [];

let store: Store;
let answers: Answer[] = [];

/**
 * Set the answers to the next requests.  The last one is repeated.  There's no connection without any answers.
 */
export const answerWith = (...newAnswers: Answer[]): void => {
  answers = newAnswers;
};

export const getStore = (): Store => store;

export const getState = (): RootState => store.getState();

export const dispatch = <T = unknown>(action: unknown): T => store.dispatch(action as Action) as unknown as T;

export const subscribe = (listener: () => void): void => {
  store.subscribe(listener);
};

const adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  const { method, url, data } = config;
  requests.push({ method, url, data: typeof data === 'string' ? JSON.parse(data) : data });
  config.onUploadProgress?.({ loaded: 1, total: 4, bytes: 1, lengthComputable: true });

  const answer = answers.length > 1 ? answers.shift() : answers[0];

  if (!answer) {
    throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
  }

  const response = { status: answer.status, statusText: '', headers: new AxiosHeaders(), config, data: answer.data };

  if (answer.status >= 400) {
    throw new AxiosError('failed', undefined, config, null, response);
  }

  return response;
};

/**
 * Give every test of a file a new store.
 */
export const setupApiStore = (): void => {
  beforeAll(() => {
    interceptor({ dispatch } as unknown as Store);
    [api, fn, s3].forEach((instance) => {
      instance.defaults.adapter = adapter;
    });
  });

  beforeEach(() => {
    store = createStore(reducer, applyMiddleware(thunk));
    answers = [];
    requests.length = 0;
    localStorage.clear();
  });
};

export type RequestCase = {
  name: string;
  // The request for one of two users, groups, logs, ...
  start: (id: number) => unknown;
  // Its part of the state
  select: (state: RootState, id: number) => Meta;
  // A successful answer.  Only for requests whose state is kept for more than one user, group, log, ...
  data?: unknown;
  defaultError?: string;
};

/**
 * Test what all requests to the API have in common.
 */
export const testRequests = (cases: RequestCase[]): void => {
  describe.each(cases)('$name', ({ start, select, data, defaultError = UNEXPECTED_ERROR }) => {
    it('is loading until there is an answer', async () => {
      const request = dispatch(start(1));
      expect(select(getState(), 1).isFetching).toBe(true);

      await request;
      expect(select(getState(), 1).isFetching).toBe(false);
    });

    it("keeps the server's error message", async () => {
      answerWith({ status: 500, data: { error: 'The database is down.' } });
      await dispatch(start(1));

      expect(select(getState(), 1)).toMatchObject({ isFetching: false, serverError: 'The database is down.' });
    });

    it('has a default error message', async () => {
      await dispatch(start(1));
      expect(select(getState(), 1)).toMatchObject({ isFetching: false, serverError: defaultError });

      answerWith({ status: 502, data: null });
      await dispatch(start(1));
      expect(select(getState(), 1)).toMatchObject({ isFetching: false, serverError: defaultError });
    });

    it.each([401, 403])('signs out and fails for the status %d', async (status) => {
      answerWith({ status, data: { error: 'Forbidden' } });
      await dispatch(start(1));

      // A request that recorded a success first would have another message
      expect(select(getState(), 1)).toMatchObject({ isFetching: false, serverError: 'Forbidden' });
      expect(getState().auth.auth).toMatchObject({ signedInUser: null, status: 'SIGNED OUT' });
    });

    if (data) {
      it.each([
        ['succeeds', { status: 200, data }],
        ['fails', { status: 500 }]
      ])('leaves the others as they were when it %s', async (_result, answer) => {
        answerWith({ status: 200, data });
        await dispatch(start(1));
        const first = select(getState(), 1);
        expect(first.isFetching).toBe(false);

        answerWith(answer);
        await dispatch(start(2));
        expect(select(getState(), 1)).toBe(first);
        expect(select(getState(), 2).isFetching).toBe(false);
      });
    }
  });
};
