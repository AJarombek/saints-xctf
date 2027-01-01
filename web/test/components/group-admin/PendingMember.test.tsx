/**
 * Unit tests for accepting and denying requests to join a group.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import { waitFor } from '@testing-library/react';
import { answerWith, requests, setupApiStore } from '../../test-utils/apiStore';
import { click } from '../../test-utils/formPages';
import {
  acceptedMember,
  admin,
  allMembers,
  clickFor,
  MemberChange,
  otherPendingMember,
  pendingMember,
  question,
  renderMembers,
  shownMembers,
  testMemberChange
} from './groupAdminPage';

const accept: MemberChange = {
  action: 'Accept',
  member: pendingMember,
  question: "Are you sure you want to accept Sam Pending as a member in Men's Cross Country?",
  confirm: 'ACCEPT MEMBERSHIP',
  confirming: 'ACCEPTING',
  request: { method: 'put', url: 'groups/members/7/sam3', data: { user: 'user', status: 'accepted' } },
  error: /^An unexpected error occurred while accepting a users membership request\./,
  membersAfter: [acceptedMember, admin, { ...pendingMember, status: 'accepted' }, otherPendingMember],
  shownAfter: { pending: ['Sam Waiting'], current: [...allMembers.current, 'Sam Pending, User, Remove'] }
};

const deny: MemberChange = {
  action: 'Deny',
  member: pendingMember,
  question:
    "Are you sure you want to deny the membership request made by Sam Pending for the group Men's Cross Country?",
  confirm: 'DENY MEMBERSHIP',
  confirming: 'DENYING',
  request: { method: 'delete', url: 'groups/members/7/sam3' },
  error: /^An unexpected error occurred while denying a users membership request\./,
  membersAfter: [acceptedMember, admin, otherPendingMember],
  shownAfter: { pending: ['Sam Waiting'], current: allMembers.current }
};

describe('PendingMember', () => {
  setupApiStore();

  beforeEach(() => {
    renderMembers();
    expect(shownMembers()).toEqual(allMembers);
  });

  describe.each([accept, deny])('$action', testMemberChange);

  it.each([
    ['Accept', 'Deny', accept, deny],
    ['Deny', 'Accept', deny, accept]
  ])('cancelling "%s" does not affect "%s"', async (_cancelled, _next, cancelled, next) => {
    answerWith({ status: 200 }, { status: 200, data: { group_members: next.membersAfter } });

    clickFor(pendingMember, cancelled.action);
    click('CANCEL');
    clickFor(pendingMember, next.action);
    expect(question()).toBe(next.question);

    click(next.confirm);
    await waitFor(() => expect(shownMembers()).toEqual(next.shownAfter));
    expect(requests[0]).toEqual(next.request);
  });
});
