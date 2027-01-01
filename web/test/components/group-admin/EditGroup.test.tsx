/**
 * Unit tests for the form where admins edit the description and the first day of the week of a group.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Provider, useSelector } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import EditGroup from '../../../src/components/group-admin/EditGroup';
import { Group, RootState } from '../../../src/redux/types';
import { answerWith, getState, getStore, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click, enter } from '../../test-utils/formPages';
import { clickRetry, closeAlert, expectRequests, failed, group, loadGroups } from './groupAdminPage';

const SAVED = 'Group Details Updated!';
const ERROR = /^Failed to update the group details\./;

const saved = { description: group.description, weekStart: 'monday' };
const edited = { description: 'Runs all year', weekStart: 'sunday' };
const editedGroup: Group = { ...group, description: 'Runs all year', week_start: 'sunday' };

const request = { method: 'put', url: 'groups/7', data: editedGroup };
const answer = (updatedGroup: Group) => ({ status: 200, data: { updated: true, group: updatedGroup } });

// The page gets the group from the store
const Page = () => <EditGroup group={useSelector((state: RootState) => state.groups.group[group.id])} />;

const weekStart = (day: 'Sunday' | 'Monday'): HTMLInputElement => screen.getByLabelText(day);

const entered = (): typeof saved => ({
  description: screen.getByPlaceholderText<HTMLTextAreaElement>('...').value,
  weekStart: screen
    .getAllByRole<HTMLInputElement>('radio')
    .filter(({ checked }) => checked)
    .map(({ value }) => value)
    .join()
});

const enterEdits = (): void => {
  enter('...', edited.description);
  fireEvent.click(weekStart('Sunday'));
  expect(entered()).toEqual(edited);
};

// The group picture has a cancel button too
const cancel = (): void => {
  const details = document.querySelector<HTMLElement>('.editGroupDetails');
  fireEvent.click(within(details).getByRole('button', { name: 'Cancel' }));
};

describe('EditGroup', () => {
  setupApiStore();

  beforeEach(() => {
    loadGroups();
    const router = createMemoryRouter([{ path: '/', element: <Page /> }]);
    render(
      <Provider store={getStore()}>
        <RouterProvider router={router} />
      </Provider>
    );
    expect(entered()).toEqual(saved);
  });

  it('saves the edited fields and keeps the others', async () => {
    answerWith(answer(editedGroup));
    enterEdits();
    click('Save Details');

    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(screen.queryByText(ERROR)).toBeNull();
    expect(requests).toEqual([request]);
    expect(entered()).toEqual(edited);
    expect(getState().groups.group[group.id]).toMatchObject(editedGroup);
    expect(button('Save Details').disabled).toBe(true);
  });

  it.each([
    ['description', () => enter('...', edited.description), { description: 'Runs all year' }],
    ['first day of the week', () => fireEvent.click(weekStart('Sunday')), { week_start: 'sunday' }]
  ])('saves only an edited %s', async (_field, edit, changes) => {
    answerWith(answer({ ...group, ...changes }));
    expect(button('Save Details').disabled).toBe(true);

    edit();
    expect(button('Save Details').disabled).toBe(false);
    click('Save Details');
    await screen.findByText(SAVED);
    expect(requests).toEqual([{ ...request, data: { ...group, ...changes } }]);
  });

  it('shows what was saved when it differs from what was entered', async () => {
    answerWith(answer({ ...editedGroup, description: 'Runs' }));
    enterEdits();
    click('Save Details');

    await screen.findByText(SAVED);
    expect(entered()).toEqual({ ...edited, description: 'Runs' });
  });

  it('restores the saved fields when it is cancelled', async () => {
    enterEdits();
    cancel();

    expect(entered()).toEqual(saved);
    expect(button('Save Details').disabled).toBe(true);
    await expectRequests(0);
  });

  it('restores the fields of the last save when it is cancelled after one', async () => {
    answerWith(answer(editedGroup));
    enterEdits();
    click('Save Details');
    await screen.findByText(SAVED);

    enter('...', 'Runs in the spring');
    fireEvent.click(weekStart('Monday'));
    cancel();
    expect(entered()).toEqual(edited);
  });

  it('shows an error when it fails, and keeps what was entered', async () => {
    answerWith(failed);
    enterEdits();
    click('Save Details');

    expect(await screen.findByText(ERROR)).toBeTruthy();
    expect(screen.queryByText(SAVED)).toBeNull();
    expect(entered()).toEqual(edited);
    expect(button('Save Details').disabled).toBe(false);
    expect(getState().groups.group[group.id]).toMatchObject(group);

    closeAlert();
    expect(screen.queryByText(ERROR)).toBeNull();
    expect(entered()).toEqual(edited);

    cancel();
    expect(entered()).toEqual(saved);
  });

  it('can be retried from the error', async () => {
    answerWith(failed, answer(editedGroup));
    enterEdits();
    click('Save Details');
    await screen.findByText(ERROR);

    clickRetry();
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(screen.queryByText(ERROR)).toBeNull();
    expect(requests).toEqual([request, request]);
  });
});
