/**
 * Reusable axios instance for making API requests to fn.saintsxctf.com.
 * @author Andrew Jarombek
 * @since 12/22/2020
 */

import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import axios from 'axios';

export const fn = axios.create({
  baseURL: '/fn/',
  timeout: 15000,
  responseType: 'json',
});

fn.interceptors.request.use(
  (req: InternalAxiosRequestConfig) => {
    // Only for sessions that aren't in the cookie yet.  Nginx adds the token of the others.
    const token = localStorage.getItem('token');

    if (token) {
      req.headers.set('Authorization', token);
    }

    return req;
  },
  (error: AxiosError) => error,
);
