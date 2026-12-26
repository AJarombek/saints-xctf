/**
 * Unit tests for the hook that sends signed in users from the signed out pages to the dashboard.
 * @author Andrew Jarombek
 * @since 12/26/2026
 */

import { renderHook } from '@testing-library/react';
import { useSelector } from 'react-redux';
import { useDashboardRedirect } from '../../src/hooks/shared';

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ ...jest.requireActual('react-router-dom'), useNavigate: () => mockNavigate }));
jest.mock('react-redux', () => ({ useDispatch: jest.fn(), useSelector: jest.fn() }));

const withState = (signedInUser: string | null, user: object) => {
  const state = { auth: { auth: { signedInUser }, user } };
  (useSelector as jest.Mock).mockImplementation((selector) => selector(state));
};

describe('useDashboardRedirect', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    localStorage.clear();
  });

  it('sends a signed in user to the dashboard', () => {
    withState('andy', { andy: { user: { username: 'andy' } } });
    const { result } = renderHook(() => useDashboardRedirect());

    expect(result.current).toBe(true);
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });

  it('leaves a signed out user on the page', () => {
    withState(null, {});
    const { result } = renderHook(() => useDashboardRedirect());

    expect(result.current).toBe(false);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
