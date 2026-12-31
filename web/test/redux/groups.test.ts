/**
 * Tests for the groups Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import {
  getGroup,
  getGroupLeaderboard,
  getGroupMembers,
  getGroupStats,
  getGroupTeam,
  putGroup,
  uploadGroupPicture
} from '../../src/redux/modules/groups';
import {
  answerWith,
  dispatch,
  getState,
  requests,
  setupApiStore,
  testRequests,
  UNEXPECTED_ERROR
} from '../test-utils/apiStore';
import { alumni } from '../test-utils/groupMocks';

const members = [{ username: 'andy', first: 'Andy', last: 'Jarombek', user: 'user', status: 'accepted' }];
const leaderboard = [{ username: 'andy', first: 'Andy', last: 'Jarombek', miles: 10 }];
const picture = new File(['picture'], 'picture.png', { type: 'image/png' });

describe('groups', () => {
  setupApiStore();

  testRequests([
    {
      name: 'getGroup',
      start: (id) => getGroup(id),
      select: (state, id) => state.groups.group[id],
      data: { group: alumni }
    },
    {
      name: 'getGroupMembers',
      start: (id) => getGroupMembers(id),
      select: (state, id) => state.groups.members[id],
      data: { group_members: members }
    },
    {
      name: 'getGroupStats',
      start: (id) => getGroupStats(id),
      select: (state, id) => state.groups.stats[id],
      data: { stats: { miles_all_time: 10 } }
    },
    {
      name: 'getGroupLeaderboard',
      start: (id) => getGroupLeaderboard(id, 'month'),
      select: (state, id) => state.groups.leaderboards[id].month,
      data: { leaderboard },
      defaultError: 'An unexpected error occurred while retrieving the leaderboard.'
    },
    {
      name: 'getGroupLeaderboard for one group',
      start: (id) => getGroupLeaderboard(1, id === 1 ? 'all' : 'week'),
      select: (state, id) => state.groups.leaderboards[1][id === 1 ? 'all' : 'week'],
      data: { leaderboard },
      defaultError: 'An unexpected error occurred while retrieving the leaderboard.'
    },
    {
      name: 'getGroupTeam',
      start: (id) => getGroupTeam(id),
      select: (state, id) => state.groups.team[id],
      data: { team: { name: 'saintsxctf' } }
    },
    {
      name: 'putGroup',
      start: (id) => putGroup({ id }),
      select: (state, id) => state.groups.updating[id],
      data: { group: alumni }
    }
  ]);

  it('gets a group and its members', async () => {
    answerWith({ status: 200, data: { group: alumni, group_members: members } });
    await dispatch(getGroup(1));
    await dispatch(getGroupMembers(1));

    expect(requests.map(({ url }) => url)).toEqual(['groups/1', 'groups/members/1']);
    expect(getState().groups.group[1]).toMatchObject(alumni);
    expect(getState().groups.members).toEqual({
      1: { isFetching: false, lastUpdated: expect.any(Number), serverError: null, items: members }
    });
  });

  it('keeps the members when they can not be loaded again', async () => {
    answerWith({ status: 200, data: { group_members: members } });
    await dispatch(getGroupMembers(1));
    answerWith({ status: 500 });
    await dispatch(getGroupMembers(1));

    expect(getState().groups.members[1]).toMatchObject({ items: members, serverError: UNEXPECTED_ERROR });
  });

  it('gets the leaderboard of an interval', async () => {
    answerWith({ status: 200, data: { leaderboard, warning: 'No exercises' } });
    await dispatch(getGroupLeaderboard(1, 'month'));
    await dispatch(getGroupLeaderboard(1, 'all'));

    expect(requests.map(({ url }) => url)).toEqual(['groups/leaderboard/1/month', 'groups/leaderboard/1']);
    expect(getState().groups.leaderboards[1].month).toMatchObject({ items: leaderboard, serverWarning: 'No exercises' });
  });

  it('updates a group', async () => {
    const updated = { ...alumni, description: 'New' };
    answerWith({ status: 200, data: { group: updated } });
    expect(await dispatch(putGroup(updated))).toEqual(updated);
    expect(requests).toEqual([{ method: 'put', url: 'groups/1', data: updated }]);

    answerWith({ status: 500 });
    expect(await dispatch(putGroup(alumni))).toBeNull();
    expect(getState().groups.updating[1].updated).toBe(false);
    expect(getState().groups.group[1].description).toBe('New');
  });

  it('uploads a group picture', async () => {
    answerWith(
      { status: 200, data: { key: 'group/1/2.png', uploadUrl: 'https://s3.amazonaws.com/bucket/2.png?signed' } },
      { status: 200 }
    );
    expect(await dispatch(uploadGroupPicture(1, picture))).toBe('2.png');

    expect(requests[0].data).toEqual({ groupId: 1, contentType: 'image/png' });
    expect(requests[1]).toMatchObject({ method: 'put', url: 'bucket/2.png?signed' });
    expect(requests[1].data).toBe(picture);
    expect(getState().groups.uploadingGroupPicture[1]).toMatchObject({ isFetching: false, uploaded: true });
  });

  it('shows that a picture was not uploaded', async () => {
    expect(await dispatch(uploadGroupPicture(1, picture))).toBeNull();
    expect(getState().groups.uploadingGroupPicture[1]).toMatchObject({
      isFetching: false,
      uploaded: false,
      serverError: UNEXPECTED_ERROR
    });
  });
});
