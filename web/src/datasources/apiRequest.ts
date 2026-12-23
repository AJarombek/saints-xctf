/**
 * Reusable axios instance for making API requests to api.saintsxctf.com.
 * @author Andrew Jarombek
 * @since 5/2/2020
 */

import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import axios from 'axios';
import type { Store } from 'redux';
import { SIGNOUT } from '../redux/modules/auth';

// Failed API requests have an error message in their body.
export type ApiError = AxiosError<{ error?: string }>;

export const api = axios.create({
  baseURL: '/api/v2/',
  timeout: 15000,
  responseType: 'json',
});

export const interceptor = (store: Store): void => {
  api.interceptors.request.use(
    (req: InternalAxiosRequestConfig) => {
      // Only for sessions that aren't in the cookie yet
      const token = localStorage.getItem('token');

      if (token) {
        req.headers.set('Authorization', `Bearer ${token}`);
      }

      return req;
    },
    (error: AxiosError) => error,
  );

  api.interceptors.response.use(
    (res: AxiosResponse) => res,
    (error: AxiosError) => {
      if ([401, 403].includes(error.response?.status)) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('sessionRenewed');
        store.dispatch({
          type: SIGNOUT,
        });
      } else {
        return Promise.reject(error);
      }
    },
  );
};
