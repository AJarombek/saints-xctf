/**
 * Reusable axios instance for making API requests to api.saintsxctf.com.
 * @author Andrew Jarombek
 * @since 5/2/2020
 */

import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { Store } from 'redux';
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
      const token = localStorage.getItem('token') ?? '';

      req.headers.set('Authorization', `Bearer ${token}`);

      return req;
    },
    (error: AxiosError) => error,
  );

  api.interceptors.response.use(
    (res: AxiosResponse) => res,
    (error: AxiosError) => {
      if (error.response?.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        store.dispatch({
          type: SIGNOUT,
        });
      } else {
        return Promise.reject(error);
      }
    },
  );
};
