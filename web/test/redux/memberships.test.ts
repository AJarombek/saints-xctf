/**
 * Tests for the memberships Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import {
  deleteGroupMembership,
  getGroupMemberships,
  updateGroupMembership
} from '../../src/redux/modules/memberships';
import { answerWith, dispatch, getState, requests, setupApiStore, testRequests } from '../test-utils/apiStore';
import { alumniMember } from '../test-utils/groupMocks';

const accepted = { user: 'user', status: 'accepted' };

describe('memberships', () => {
  setupApiStore();

  testRequests([
    {
      name: 'getGroupMemberships',
      start: () => getGroupMemberships('andy'),
      select: (state) => state.memberships.groups
    },
    {
      name: 'updateGroupMembership',
      start: (id) => updateGroupMembership(accepted, id, 'andy'),
      select: (state, id) => state.memberships.updateMemberships[id].andy,
      data: { updated: true }
    },
    {
      name: 'updateGroupMembership in one group',
      start: (id) => updateGroupMembership(accepted, 1, `user${id}`),
      select: (state, id) => state.memberships.updateMemberships[1][`user${id}`],
      data: { updated: true }
    },
    {
      name: 'deleteGroupMembership',
      start: (id) => deleteGroupMembership(id, 'andy'),
      select: (state, id) => state.memberships.deleteMemberships[id].andy,
      data: { deleted: true }
    },
    {
      name: 'deleteGroupMembership in one group',
      start: (id) => deleteGroupMembership(1, `user${id}`),
      select: (state, id) => state.memberships.deleteMemberships[1][`user${id}`],
      data: { deleted: true }
    }
  ]);

  it('gets the groups of a user', async () => {
    answerWith({ status: 200, data: { groups: [alumniMember] } });
    await dispatch(getGroupMemberships('andy'));

    expect(requests[0]).toMatchObject({ method: 'get', url: 'users/groups/andy' });
    expect(getState().memberships.groups).toMatchObject({ items: [alumniMember], serverError: null });
  });

  it('updates a membership', async () => {
    answerWith({ status: 200, data: { updated: true } });
    expect(await dispatch(updateGroupMembership(accepted, 1, 'andy'))).toBe(true);
    expect(requests).toEqual([{ method: 'put', url: 'groups/members/1/andy', data: accepted }]);
    expect(getState().memberships.updateMemberships[1].andy.updated).toBe(true);

    answerWith({ status: 500 });
    expect(await dispatch(updateGroupMembership(accepted, 1, 'andy'))).toBe(false);
    expect(getState().memberships.updateMemberships[1].andy.updated).toBe(false);
  });

  it('deletes a membership', async () => {
    answerWith({ status: 204 });
    expect(await dispatch(deleteGroupMembership(1, 'andy'))).toBe(true);
    expect(requests[0]).toMatchObject({ method: 'delete', url: 'groups/members/1/andy' });
    expect(getState().memberships.deleteMemberships[1].andy.deleted).toBe(true);

    answerWith({ status: 500 });
    expect(await dispatch(deleteGroupMembership(1, 'andy'))).toBe(false);
    expect(getState().memberships.deleteMemberships[1].andy.deleted).toBe(false);
  });
});
