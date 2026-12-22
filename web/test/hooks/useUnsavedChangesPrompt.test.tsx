/**
 * Unit tests for the hook that protects unsaved changes.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import { useUnsavedChangesPrompt } from '../../src/hooks/shared';

const Page = ({ unsaved }: { unsaved: boolean }) => {
  useUnsavedChangesPrompt('Leave this page?', unsaved);
  return <Link to="/other">Leave</Link>;
};

const leavePage = async (unsaved: boolean, answer: boolean): Promise<string> => {
  window.confirm = jest.fn(() => answer);
  const router = createMemoryRouter([
    { path: '/', element: <Page unsaved={unsaved} /> },
    { path: '/other', element: <p>Other page</p> },
  ]);
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByText('Leave'));
  await screen.findByText(answer || !unsaved ? 'Other page' : 'Leave');
  return router.state.location.pathname;
};

describe('useUnsavedChangesPrompt', () => {
  it('leaves without a question when everything is saved', async () => {
    expect(await leavePage(false, false)).toBe('/other');
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it('leaves after the user confirms', async () => {
    expect(await leavePage(true, true)).toBe('/other');
    expect(window.confirm).toHaveBeenCalledWith('Leave this page?');
  });

  it('stays when the user cancels', async () => {
    expect(await leavePage(true, false)).toBe('/');
    expect(window.confirm).toHaveBeenCalledTimes(1);
  });
});
