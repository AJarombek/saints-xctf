/**
 * Unit tests for demoting the admins of a group and removing its members.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import { setupApiStore } from '../../test-utils/apiStore';
import {
  acceptedMember,
  admin,
  allMembers,
  MemberChange,
  otherPendingMember,
  pendingMember,
  renderMembers,
  shownMembers,
  testMemberChange
} from './groupAdminPage';

const demote: MemberChange = {
  action: 'Demote',
  member: admin,
  question: "Are you sure you want to demote Sam Admin from their administrator position in Men's Cross Country?",
  confirm: 'DEMOTE',
  confirming: 'DEMOTING',
  request: { method: 'put', url: 'groups/members/7/sam2', data: { user: 'user', status: 'accepted' } },
  error: /^An unexpected error occurred while updating a users membership\./,
  membersAfter: [acceptedMember, { ...admin, user: 'user' }, pendingMember, otherPendingMember],
  shownAfter: { ...allMembers, current: ['Sam Accepted, User, Remove', 'Sam Admin, User, Remove'] }
};

const remove: MemberChange = {
  action: 'Remove',
  member: acceptedMember,
  question: "Are you sure you want to remove Sam Accepted from Men's Cross Country?",
  confirm: 'REMOVE',
  confirming: 'REMOVING',
  request: { method: 'delete', url: 'groups/members/7/sam1' },
  error: /^An unexpected error occurred while revoking a users membership\./,
  membersAfter: [admin, pendingMember, otherPendingMember],
  shownAfter: { ...allMembers, current: ['Sam Admin, Admin, Demote'] }
};

describe('CurrentMember', () => {
  setupApiStore();

  beforeEach(() => {
    renderMembers();
    expect(shownMembers()).toEqual(allMembers);
  });

  describe.each([demote, remove])('$action', testMemberChange);
});
