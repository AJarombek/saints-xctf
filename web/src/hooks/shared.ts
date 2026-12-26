/**
 * Custom React hooks which are used throughout the application.
 * @author Andrew Jarombek
 * @since 11/12/2020
 */

import type {
  ExerciseFilters,
  GroupMember,
  RangeViewExerciseType,
  RangeViewExerciseTypeFilters,
  RangeViewItem,
  RootState,
} from '../redux/types';
import { useEffect, useMemo, useState } from 'react';
import { setUserFromStorage } from '../redux/modules/auth';
import { userAuthenticated } from '../utils/auth';
import { renewSession } from '../utils/session';
import { useDispatch, useSelector } from 'react-redux';
import { useBlocker, useNavigate, useLocation } from 'react-router-dom';
import { getGroupMemberships } from '../redux/modules/memberships';
import { getRangeView } from '../redux/modules/rangeView';
import moment from 'moment';

/**
 * Custom React hook which constructs an exercise type string from an exercise filter object.
 * @param selectedFilters The resulting exercise type string (see {@code RangeViewExerciseType}).
 */
export const useExerciseFilter = (selectedFilters: ExerciseFilters): RangeViewExerciseType => {
  const [filter, setFilter] = useState<RangeViewExerciseType>('r');

  useEffect(() => {
    setFilter(
      (`${selectedFilters.run ? 'r' : ''}${selectedFilters.bike ? 'b' : ''}` +
        `${selectedFilters.swim ? 's' : ''}${selectedFilters.other ? 'o' : ''}`) as RangeViewExerciseType,
    );
  }, [selectedFilters]);

  return filter;
};

/**
 * Send a user who is already signed in to the dashboard, from a page for signed out users.
 * @return Whether a user is signed in.
 */
export const useDashboardRedirect = (): boolean => {
  const navigate = useNavigate();

  const auth = useSelector((state: RootState) => state.auth.auth);
  const users = useSelector((state: RootState) => state.auth.user);

  const signedIn = userAuthenticated(users, auth.signedInUser);

  useEffect(() => {
    if (signedIn) {
      navigate('/dashboard');
    }
  }, [signedIn, navigate]);

  return signedIn;
};

/**
 * Perform a check to see if there is a user signed in.
 */
export const useSignInCheck = (redirect = true): boolean => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const auth = useSelector((state: RootState) => state.auth.auth);
  const users = useSelector((state: RootState) => state.auth.user);

  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));

    if (!Object.keys(users).length && storedUser) {
      dispatch(setUserFromStorage(storedUser));
    } else if (!userAuthenticated(users, auth.signedInUser) && !storedUser) {
      if (redirect) {
        navigate('/');
      }
      setIsSignedIn(false);
    } else {
      setIsSignedIn(true);
    }
  }, [users, auth.signedInUser, navigate, dispatch, redirect]);

  return isSignedIn;
};

export const useAdminCheck = (redirect = true): boolean => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const auth = useSelector((state: RootState) => state.auth.auth);
  const membershipInfo = useSelector((state: RootState) => state.memberships.groups);

  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (auth.signedInUser) {
      const adminCount = membershipInfo.items?.filter(
        (member: GroupMember) => member.user === 'admin' && member.status === 'accepted',
      ).length;

      if (!membershipInfo.isFetching && !membershipInfo.serverError && !membershipInfo.items) {
        dispatch(getGroupMemberships(auth.signedInUser));
      } else if (membershipInfo.items) {
        if (!adminCount || membershipInfo.serverError) {
          if (redirect) {
            navigate('/');
          }
          setIsAdmin(false);
        } else {
          setIsAdmin(true);
        }
      }
    }
  }, [auth.signedInUser, dispatch, navigate, membershipInfo, redirect]);

  return isAdmin;
};

export const useHeaders = (defaultHeaders: string[], isAdmin: boolean): string[] => {
  const [headers, setHeaders] = useState<string[]>([]);

  useEffect(() => {
    const newHeaders = [...defaultHeaders];

    if (isAdmin) {
      newHeaders.push('admin');
    }

    if (headers.length !== newHeaders.length) {
      setHeaders(newHeaders);
    }
  }, [defaultHeaders, headers.length, isAdmin]);

  return headers;
};

export const useScrollToTop = (): void => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
};

/**
 * Keep the user signed in while they visit pages.
 */
export const useSessionRenewal = (): void => {
  const location = useLocation();

  useEffect(() => {
    renewSession();
  }, [location]);
};

export const useSetTitle = (title: string): void => {
  useEffect(() => {
    document.title = title;
  }, [title]);
};

/**
 * Ask for confirmation before the user leaves a page with unsaved changes.
 * @param message The question that is shown to the user.
 * @param when Whether there are unsaved changes.
 */
export const useUnsavedChangesPrompt = (message: string, when: boolean): void => {
  const blocker = useBlocker(when);

  useEffect(() => {
    if (blocker.state === 'blocked') {
      if (window.confirm(message)) {
        blocker.proceed();
      } else {
        blocker.reset();
      }
    }
  }, [blocker, message]);

  // Closing or reloading the tab. Browsers show their own message.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent): void => e.preventDefault();

    if (when) {
      window.addEventListener('beforeunload', onBeforeUnload);
    }

    return (): void => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [when]);
};

/**
 * Custom React hook which loads the exercise totals of each day in a date range.  They are loaded every time that the
 * component is shown or its range changes, because logs can change at any time.
 * @param rangeViews The range views of the user in the Redux store.
 * @param username The user to load exercises for.
 * @param filter The types of exercises to include.
 * @param start The first day of the range.
 * @param end The last day of the range.
 * @return The days that have exercises, with dates formatted as YYYY-MM-DD, and whether loading them failed.
 */
export const useRangeView = (
  rangeViews: RangeViewExerciseTypeFilters,
  username: string,
  filter: RangeViewExerciseType,
  start: moment.Moment,
  end: moment.Moment,
): { items: RangeViewItem[]; error: boolean; clearError: () => void } => {
  const dispatch = useDispatch();
  const [error, setError] = useState(false);

  const startDate = start.format('YYYY-MM-DD');
  const endDate = end.format('YYYY-MM-DD');

  useEffect(() => {
    let current = true;

    if (username) {
      dispatch(getRangeView('users', username, filter, startDate, endDate)).then((success) => {
        if (current) {
          setError(!success);
        }
      });
    }

    return (): void => {
      current = false;
    };
  }, [dispatch, username, filter, startDate, endDate]);

  const items = rangeViews?.[filter]?.[`${startDate}:${endDate}`]?.items;

  // The API returns each date as midnight in GMT, so the date is only right when it's read in GMT.
  return {
    items: useMemo(
      () => (items ?? []).map((item) => ({ ...item, date: moment.utc(item.date).format('YYYY-MM-DD') })),
      [items],
    ),
    error,
    clearError: (): void => setError(false),
  };
};
