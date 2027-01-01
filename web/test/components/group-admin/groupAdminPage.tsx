/**
 * A group with members, and functions that render the page where its admins manage them, for tests of that page.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import ManageUsers from '../../../src/components/group-admin/ManageUsers';
import { getGroupMembersSuccess, getGroupSuccess, getGroupTeamSuccess } from '../../../src/redux/modules/groups';
import { Group, MemberDetails } from '../../../src/redux/types';
import { answerWith, dispatch, requests } from '../../test-utils/apiStore';
import { button, click, renderPage } from '../../test-utils/formPages';

export const group: Group = {
  id: 7,
  group_name: 'mensxc',
  group_title: "Men's Cross Country",
  grouppic_name: 'team.png',
  description: 'Runs in the fall',
  week_start: 'monday'
};

const member = (username: string, last: string, user: string, status: string): MemberDetails => ({
  username,
  first: 'Sam',
  last,
  member_since: '2020-09-01',
  user,
  status
});

export const acceptedMember = member('sam1', 'Accepted', 'user', 'accepted');
export const admin = member('sam2', 'Admin', 'admin', 'accepted');
export const pendingMember = member('sam3', 'Pending', 'user', 'pending');
export const otherPendingMember = member('sam4', 'Waiting', 'user', 'pending');

const members = [acceptedMember, admin, pendingMember, otherPendingMember];

export const failed = { status: 500, data: { error: 'The database is down.' } };

/**
 * Save the group and another one in the store, as if they were loaded before.
 */
export const loadGroups = (): void => {
  const team = { name: 'example', title: 'Example Team' };

  dispatch(getGroupSuccess(group, group.id));
  dispatch(getGroupSuccess({ ...group, id: 8, group_title: 'Alumni' }, 8));
  dispatch(getGroupTeamSuccess(team, group.id));
  dispatch(getGroupTeamSuccess({ name: 'other', title: 'Other Team' }, 8));
};

/**
 * Render the list of members, which were loaded before.
 */
export const renderMembers = (): void => {
  loadGroups();
  dispatch(getGroupMembersSuccess(members, group.id));
  renderPage(<ManageUsers groupId={group.id} />);
};

type ShownMembers = { pending: string[]; current: string[] };

const rows = (type: 'pendingMember' | 'currentMember'): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-cypress="${type}"]`)
];

/**
 * Get the names of the members on the page, and the role and button of those who were accepted.
 */
export const shownMembers = (): ShownMembers => ({
  pending: rows('pendingMember').map((row) => row.querySelector('p').textContent),
  current: rows('currentMember').map((row) => [...row.children].map(({ textContent }) => textContent).join(', '))
});

export const allMembers: ShownMembers = {
  pending: ['Sam Pending', 'Sam Waiting'],
  current: ['Sam Accepted, User, Remove', 'Sam Admin, Admin, Demote']
};

/**
 * Click on a button next to a member, such as "Accept".
 */
export const clickFor = ({ first, last }: MemberDetails, name: string): void => {
  const row = [...rows('pendingMember'), ...rows('currentMember')].find((element) =>
    element.textContent.startsWith(`${first} ${last}`)
  );
  fireEvent.click(within(row).getByRole('button', { name }));
};

/**
 * Get the question that has to be confirmed.  It's null when there is none.
 */
export const question = (): string =>
  document.querySelector('[data-cypress$="Modal"] > p')?.textContent.replace(/\s+/g, ' ') ?? null;

export const closeAlert = (): void => {
  fireEvent.click(document.querySelector('[data-cypress="alertCloseIcon"]'));
};

export const clickRetry = (): void => {
  fireEvent.click(screen.getByText('Retry'));
};

/**
 * Check how many requests were sent.  They're sent a moment after the click, so this waits for more.
 */
export const expectRequests = async (count: number): Promise<void> => {
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  expect(requests).toHaveLength(count);
};

export type MemberChange = {
  // The button next to the member
  action: string;
  member: MemberDetails;
  question: string;
  // The button that confirms the change, before and after it's clicked
  confirm: string;
  confirming: string;
  request: { method: string; url: string; data?: unknown };
  error: RegExp;
  membersAfter: MemberDetails[];
  shownAfter: ShownMembers;
};

const reload = { method: 'get', url: 'groups/members/7' };

/**
 * Test what all changes to a member have in common.  The members have to be on the page.
 */
export const testMemberChange = (change: MemberChange): void => {
  const { action, member, confirm, confirming, request, error, membersAfter, shownAfter } = change;
  const changed = [{ status: 200 }, { status: 200, data: { group_members: membersAfter } }];

  it('changes the member after it is confirmed, and reloads the members', async () => {
    answerWith(...changed);

    clickFor(member, action);
    expect(question()).toBe(change.question);
    await expectRequests(0);

    click(confirm);
    await waitFor(() => expect(shownMembers()).toEqual(shownAfter));
    expect(requests).toEqual([request, reload]);
    expect(question()).toBeNull();
    expect(screen.queryByText(error)).toBeNull();
  });

  it('changes nothing when it is cancelled', async () => {
    clickFor(member, action);
    click('CANCEL');

    expect(question()).toBeNull();
    await expectRequests(0);
    expect(shownMembers()).toEqual(allMembers);
  });

  it('is only sent once when it is confirmed twice', async () => {
    answerWith(...changed);

    clickFor(member, action);
    click(confirm);
    expect(button(confirming).disabled).toBe(true);
    click(confirming);

    await expectRequests(2);
    expect(requests).toEqual([request, reload]);
  });

  it('shows an error when it fails, and changes nothing', async () => {
    answerWith(failed);

    clickFor(member, action);
    click(confirm);
    expect(await screen.findByText(error)).toBeTruthy();
    expect(question()).toBeNull();
    await expectRequests(1);
    expect(shownMembers()).toEqual(allMembers);

    closeAlert();
    expect(screen.queryByText(error)).toBeNull();
  });

  it('can be tried again after it failed', async () => {
    answerWith(failed, ...changed);

    clickFor(member, action);
    click(confirm);
    await screen.findByText(error);

    clickFor(member, action);
    click(confirm);
    await waitFor(() => expect(shownMembers()).toEqual(shownAfter));
    expect(requests).toEqual([request, request, reload]);
  });
};
