/**
 * Unit tests for changing, saving and canceling the details on the edit profile page, and for leaving it with unsaved
 * changes.
 * @author Andrew Jarombek
 * @since 1/2/2027
 */

import React from 'react';
import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider, useSelector } from 'react-redux';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import EditProfile from '../../../src/components/profile/EditProfile';
import { getUserMembershipsSuccess, setUser } from '../../../src/redux/modules/profile';
import { RootState, User } from '../../../src/redux/types';
import { answerWith, dispatch, getStore, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click } from '../../test-utils/formPages';
import { changeTeam, riverRunners, shownTeams } from './membershipsPage';

const SAVE = 'Save Details';
const SAVED = 'Profile Details Updated!';
const SAVE_ERROR = /^Failed to update the user's profile details\./;
const UNSAVED_CHANGES = 'You have unsaved changes to your profile.  Are you sure you want to navigate away?';

const FIRST_NAME_WARNING = 'First name is a required field.';
const LAST_NAME_WARNING = 'Last name is a required field.';
const EMAIL_WARNING = 'A valid email address is required.';

// The details that are saved
const details: User = {
  username: 'andy',
  first: 'Andy',
  last: 'Runner',
  profilepic_name: 'andy.jpg',
  description: 'I like to run.',
  class_year: 2017,
  location: 'Springfield',
  favorite_event: '5000m',
  email: 'andy@example.com',
  week_start: 'monday'
};

// Another value for every detail that can be changed
const changes: User = {
  first: 'Andrew',
  last: 'Walker',
  email: 'andrew.walker@mail.example.com',
  class_year: 2018,
  location: 'Shelbyville',
  favorite_event: 'Marathon',
  description: 'I like to walk.',
  week_start: 'sunday'
};

const failed = { status: 500, data: { updated: false, user: null, error: 'the user failed to update' } };

const inputNames = {
  first: 'first',
  last: 'last',
  email: 'email',
  class_year: 'classYear',
  location: 'location',
  favorite_event: 'favoriteEvent'
};

const element = (detail: string): HTMLInputElement | HTMLTextAreaElement =>
  detail === 'description'
    ? screen.getByPlaceholderText<HTMLTextAreaElement>('...')
    : document.querySelector<HTMLInputElement>(`input[name="${inputNames[detail]}"]`);

const change = (newDetails: User): void => {
  Object.entries(newDetails).forEach(([detail, value]) => {
    if (detail === 'week_start') {
      fireEvent.click(screen.getByLabelText(value === 'sunday' ? 'Sunday' : 'Monday'));
    } else {
      fireEvent.change(element(detail), { target: { value: `${value}` } });
    }
  });
};

/**
 * Get the details that the form shows, in the format of the API.
 */
const shownDetails = (): User => ({
  first: element('first').value,
  last: element('last').value,
  email: element('email').value,
  class_year: +element('class_year').value,
  location: element('location').value,
  favorite_event: element('favorite_event').value,
  description: element('description').value,
  week_start: document.querySelector<HTMLInputElement>('input[name="weekStart"]:checked').value
});

const shownWarnings = (): string[] =>
  [FIRST_NAME_WARNING, LAST_NAME_WARNING, EMAIL_WARNING].filter((warning) => !screen.getByText(warning).hidden);

/**
 * Save the details, and get the body of the request.
 * @param savedDetails The details that the API returns.
 */
const save = async (savedDetails: User): Promise<unknown> => {
  requests.length = 0;
  answerWith({ status: 200, data: { updated: true, user: savedDetails } });
  click(SAVE);
  await screen.findByText(SAVED);

  expect(requests).toEqual([{ method: 'put', url: 'users/andy', data: expect.anything() }]);
  return requests[0].data;
};

// The picture and the teams have their own cancel buttons below it.
const cancel = (): void => {
  fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]);
};

const failToSave = async (): Promise<void> => {
  answerWith(failed);
  click(SAVE);
  await screen.findByText(SAVE_ERROR);
};

// Like the profile page, it uses the user in the store.
const EditProfilePage: React.FunctionComponent = () => (
  <>
    <EditProfile user={useSelector((state: RootState) => state.profile.users.andy.user)} />
    <Link to="/dashboard">Dashboard</Link>
  </>
);

const renderEditProfile = (): void => {
  const router = createMemoryRouter([
    { path: '/', element: <EditProfilePage /> },
    { path: '/dashboard', element: <p>The dashboard</p> }
  ]);

  render(
    <Provider store={getStore()}>
      <RouterProvider router={router} />
    </Provider>
  );
};

describe('EditProfile', () => {
  setupApiStore();

  beforeEach(() => {
    dispatch(setUser(details));
  });

  it("loads the user's teams", async () => {
    answerWith({ status: 200, data: { memberships: [riverRunners] } });
    renderEditProfile();

    await waitFor(() => expect(Object.keys(shownTeams())).toEqual(['River Runners']));
    expect(requests).toEqual([{ method: 'get', url: 'users/memberships/andy', data: undefined }]);
  });

  describe('with the teams loaded', () => {
    beforeEach(() => {
      dispatch(getUserMembershipsSuccess('andy', [riverRunners]));
      renderEditProfile();
    });

    it('shows the saved details, which can only be saved after a change', () => {
      const { username: _username, profilepic_name: _picture, ...shown } = details;
      expect(shownDetails()).toEqual(shown);
      expect(shownWarnings()).toEqual([]);
      expect(button(SAVE).disabled).toBe(true);
    });

    describe('saving', () => {
      afterEach(() => {
        jest.useRealTimers();
      });

      it('sends everything that was changed', async () => {
        change(changes);
        expect(shownDetails()).toEqual(changes);
        expect(await save({ ...details, ...changes })).toEqual({ ...details, ...changes });
      });

      it.each(Object.keys(changes))('sends the other details as they were when only %s changed', async (detail) => {
        const newDetails = { ...details, [detail]: changes[detail] };
        change({ [detail]: changes[detail] });
        expect(await save(newDetails)).toEqual(newDetails);
      });

      it('shows what the API returned', async () => {
        const returned = { ...changes, first: 'Drew', class_year: 2019, week_start: 'monday' };
        change(changes);
        await save({ ...details, ...returned });

        expect(shownDetails()).toEqual(returned);
        expect(screen.queryByText(SAVE_ERROR)).toBeNull();
        expect(button(SAVE).disabled).toBe(true);
      });

      it("isn't possible while the details are being saved", async () => {
        change({ first: 'Andrew' });
        answerWith(failed);
        click(SAVE);
        expect(button('Saving Details...').disabled).toBe(true);

        await screen.findByText(SAVE_ERROR);
        expect(button(SAVE).disabled).toBe(false);
      });

      it.each([
        ['the API fails', [failed]],
        ['there is no connection', []]
      ])('shows an error and keeps what was typed when %s', async (_reason, answers) => {
        change(changes);
        answerWith(...answers);
        click(SAVE);

        expect(await screen.findByText(SAVE_ERROR)).toBeTruthy();
        expect(screen.queryByText(SAVED)).toBeNull();
        expect(shownDetails()).toEqual(changes);

        // It can be saved again.
        expect(await save({ ...details, ...changes })).toEqual({ ...details, ...changes });
      });

      it('shows the error until it is closed', async () => {
        change(changes);
        await failToSave();

        fireEvent.click(document.querySelector('[data-cypress="alertCloseIcon"]'));
        expect(screen.queryByText(SAVE_ERROR)).toBeNull();
        expect(shownDetails()).toEqual(changes);
      });

      it('says that the details are saved for three seconds', async () => {
        // jest.config.js only fakes the date.
        jest.useFakeTimers({ now: Date.now(), doNotFake: [] });
        change(changes);
        await save({ ...details, ...changes });

        await act(() => jest.advanceTimersByTimeAsync(2500));
        expect(screen.getByText(SAVED)).toBeTruthy();
        await act(() => jest.advanceTimersByTimeAsync(500));
        expect(screen.queryByText(SAVED)).toBeNull();
      });

      it('sends the same details again with the retry button of the error', async () => {
        change(changes);
        await failToSave();

        requests.length = 0;
        answerWith({ status: 200, data: { updated: true, user: { ...details, ...changes } } });
        fireEvent.click(screen.getByText('Retry'));

        expect(await screen.findByText(SAVED)).toBeTruthy();
        expect(requests).toEqual([{ method: 'put', url: 'users/andy', data: { ...details, ...changes } }]);
      });
    });

    describe('required details', () => {
      it.each([
        ['first', '', FIRST_NAME_WARNING],
        ['last', '', LAST_NAME_WARNING],
        ['email', '', EMAIL_WARNING],
        ['email', 'andy', EMAIL_WARNING],
        ['email', 'andy@example', EMAIL_WARNING],
        ['email', '@example.com', EMAIL_WARNING],
        ['email', 'andy runner@example.com', EMAIL_WARNING]
      ])('warns when %s is "%s", until it is fixed', (detail, value, warning) => {
        change({ [detail]: value });
        expect(shownWarnings()).toEqual([warning]);
        expect(button(SAVE).disabled).toBe(true);

        change({ [detail]: changes[detail] });
        expect(shownWarnings()).toEqual([]);
        expect(button(SAVE).disabled).toBe(false);
      });
    });

    describe('canceling', () => {
      it('puts back all details', async () => {
        const shown = shownDetails();
        change(changes);
        cancel();

        expect(shownDetails()).toEqual(shown);
        expect(button(SAVE).disabled).toBe(true);
        expect(requests).toEqual([]);

        // None of them are sent with a later change.
        change({ location: 'Ogdenville' });
        expect(await save(details)).toEqual({ ...details, location: 'Ogdenville' });
      });

      it('puts back what was saved last', async () => {
        change(changes);
        await save({ ...details, ...changes });

        change({ first: 'Drew', week_start: 'monday' });
        cancel();
        expect(shownDetails()).toEqual(changes);
      });
    });

    describe('leaving the page', () => {
      let confirm: jest.SpyInstance;

      beforeEach(() => {
        confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
      });

      afterEach(() => {
        confirm.mockRestore();
      });

      const leave = async (): Promise<void> => {
        await act(async () => {
          fireEvent.click(screen.getByText('Dashboard'));
        });
      };

      // Browsers ask before they close or reload a tab when this event is canceled.
      const asksBeforeClosing = (): boolean => {
        const event = createEvent('beforeunload', window, { cancelable: true });
        fireEvent(window, event);
        return event.defaultPrevented;
      };

      const expectToLeaveWithoutQuestion = async (): Promise<void> => {
        expect(asksBeforeClosing()).toBe(false);
        await leave();
        expect(screen.getByText('The dashboard')).toBeTruthy();
        expect(confirm).not.toHaveBeenCalled();
      };

      it("doesn't ask without changes", expectToLeaveWithoutQuestion);

      it('asks with unsaved details, and keeps them when the user stays', async () => {
        change(changes);
        expect(asksBeforeClosing()).toBe(true);

        await leave();
        expect(confirm.mock.calls).toEqual([[UNSAVED_CHANGES]]);
        expect(screen.queryByText('The dashboard')).toBeNull();
        expect(shownDetails()).toEqual(changes);
      });

      it('leaves with unsaved details when the user confirms it', async () => {
        confirm.mockReturnValue(true);
        change({ description: '' });

        await leave();
        expect(confirm.mock.calls).toEqual([[UNSAVED_CHANGES]]);
        expect(screen.getByText('The dashboard')).toBeTruthy();
      });

      it('asks after the details failed to save', async () => {
        change(changes);
        await failToSave();

        await leave();
        expect(confirm.mock.calls).toEqual([[UNSAVED_CHANGES]]);
        expect(screen.queryByText('The dashboard')).toBeNull();
      });

      it("doesn't ask after the details are saved", async () => {
        change(changes);
        await save({ ...details, ...changes });
        await expectToLeaveWithoutQuestion();
      });

      it("doesn't ask after the details are canceled", async () => {
        change(changes);
        cancel();
        await expectToLeaveWithoutQuestion();
      });

      it('asks with an unsaved team, also after the details are saved', async () => {
        changeTeam('River Runners', 'LEAVE');
        change(changes);
        await save({ ...details, ...changes });

        await leave();
        expect(confirm.mock.calls).toEqual([[UNSAVED_CHANGES]]);
      });

      it('asks with an unsaved picture', async () => {
        const picture = new File(['picture'], 'picture.png', { type: 'image/png' });
        fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [picture] } });

        await leave();
        expect(confirm.mock.calls).toEqual([[UNSAVED_CHANGES]]);
      });
    });
  });
});
