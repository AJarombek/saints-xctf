/**
 * Utility functions for the session of the signed in user.  The session is in a cookie that JavaScript can't read.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

import { api } from '../datasources/apiRequest';

const RENEW_AFTER_MILLISECONDS = 24 * 60 * 60 * 1000;

/**
 * Remember that there's a new session in the cookie, so that it isn't renewed for a day.
 */
export function setSessionRenewed(): void {
  localStorage.removeItem('token');
  localStorage.setItem('sessionRenewed', `${Date.now()}`);
}

/**
 * Renew the session of the signed in user once a day.  Users whose session has ended are signed out.
 */
export async function renewSession(): Promise<void> {
  // Before version 2.1.2, the session was a token in the local storage.  Renewing it moves it to the cookie.  Those
  // tokens last seven days, so everything about them can be removed in 2027.
  const token = localStorage.getItem('token');
  const age = Date.now() - Number(localStorage.getItem('sessionRenewed'));

  if (!token && (age < RENEW_AFTER_MILLISECONDS || !localStorage.getItem('user'))) {
    return;
  }

  try {
    // There's no response if the session has ended.
    if (await api.post('session')) {
      setSessionRenewed();
    }
  } catch {
    // The current session still works, so try again on the next page.
  }
}
