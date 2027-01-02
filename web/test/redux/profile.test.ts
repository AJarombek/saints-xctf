/**
 * Tests for the profile Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import {
  getUser,
  getUserFlair,
  getUserMemberships,
  getUserStats,
  putUser,
  setUser,
  updateUserMemberships,
  uploadProfilePicture
} from '../../src/redux/modules/profile';
import {
  answerWith,
  dispatch,
  getState,
  requests,
  setupApiStore,
  subscribe,
  testRequests,
  UNEXPECTED_ERROR
} from '../test-utils/apiStore';
import { alumniMember } from '../test-utils/groupMocks';

const user = { username: 'andy', first: 'Andy' };
const flair = [{ flair_id: 1, username: 'andy', flair: 'Site Creator' }];
const memberships = [
  { team_name: 'saintsxctf', title: 'SaintsXCTF', status: 'accepted', user: 'user', groups: [alumniMember] }
];
const picture = new File(['picture'], 'picture.png', { type: 'image/png' });

describe('profile', () => {
  setupApiStore();

  testRequests([
    {
      name: 'getUser',
      start: (id) => getUser(`user${id}`),
      select: (state, id) => state.profile.users[`user${id}`].user,
      data: { user }
    },
    {
      name: 'putUser',
      start: (id) => putUser({ username: `user${id}` }),
      select: (state, id) => state.profile.users[`user${id}`].updating,
      data: { user }
    },
    {
      name: 'getUserFlair',
      start: (id) => getUserFlair(`user${id}`),
      select: (state, id) => state.profile.users[`user${id}`].flair,
      data: { flair }
    },
    {
      name: 'getUserStats',
      start: (id) => getUserStats(`user${id}`),
      select: (state, id) => state.profile.users[`user${id}`].stats,
      data: { stats: { miles_all_time: 10 } },
      defaultError: 'An unexpected error occurred retrieving user statistics.'
    },
    {
      name: 'getUserMemberships',
      start: (id) => getUserMemberships(`user${id}`),
      select: (state, id) => state.profile.users[`user${id}`].memberships,
      data: { memberships }
    },
    {
      name: 'updateUserMemberships',
      start: (id) => updateUserMemberships(`user${id}`, [], [], [], []),
      select: (state, id) => state.profile.users[`user${id}`].updateMemberships,
      data: { updated: true }
    }
  ]);

  it('keeps everything about a user together', async () => {
    answerWith({ status: 200, data: { user, flair, memberships, stats: { miles_all_time: 10 } } });
    await dispatch(getUser('andy'));
    await dispatch(getUserFlair('andy'));
    await dispatch(getUserStats('andy'));
    expect(await dispatch(getUserMemberships('andy'))).toEqual(memberships);

    expect(requests.map(({ url }) => url)).toEqual([
      'users/andy',
      'users/flair/andy',
      'users/statistics/andy',
      'users/memberships/andy'
    ]);
    expect(getState().profile.users.andy).toMatchObject({
      user,
      flair: { items: flair },
      stats: { miles_all_time: 10 },
      memberships: { teams: memberships }
    });
  });

  it('updates a user', async () => {
    answerWith({ status: 200, data: { user: { ...user, first: 'Andrew' } } });
    expect(await dispatch(putUser(user))).toMatchObject({ first: 'Andrew' });

    expect(requests).toEqual([{ method: 'put', url: 'users/andy', data: user }]);
    expect(getState().profile.users.andy).toMatchObject({ user: { first: 'Andrew' }, updating: { updated: true } });
    expect(JSON.parse(localStorage.getItem('user'))).toMatchObject({ first: 'Andrew' });
  });

  it('keeps the user when an update fails', async () => {
    dispatch(setUser(user));
    expect(await dispatch(putUser({ ...user, first: 'Andrew' }))).toBeNull();

    expect(getState().profile.users.andy.user).toMatchObject({ ...user, isFetching: false });
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('updates memberships', async () => {
    const group = { team_name: 'saintsxctf', group_name: 'alumni' };
    answerWith({ status: 200, data: { updated: true } });
    expect(await dispatch(updateUserMemberships('andy', ['a'], ['b'], [group], []))).toBe(true);

    expect(requests[0].data).toEqual({
      teams_joined: ['a'],
      teams_left: ['b'],
      groups_joined: [group],
      groups_left: []
    });
    expect(getState().profile.users.andy.updateMemberships.updated).toBe(true);

    answerWith({ status: 500 });
    expect(await dispatch(updateUserMemberships('andy', [], [], [], []))).toBe(false);
    expect(getState().profile.users.andy.updateMemberships.updated).toBe(false);
  });

  it('uploads a profile picture', async () => {
    const sizes: number[] = [];
    subscribe(() => sizes.push(getState().profile.users.andy.uploadingProfilePicture.uploadedSize));
    answerWith(
      { status: 200, data: { key: 'profile/andy/1.png', uploadUrl: 'https://s3.amazonaws.com/bucket/1.png?signed' } },
      { status: 200 }
    );
    expect(await dispatch(uploadProfilePicture('andy', picture))).toBe('1.png');

    expect(requests[0].data).toEqual({ username: 'andy', contentType: 'image/png' });
    expect(requests[1]).toMatchObject({ method: 'put', url: 'bucket/1.png?signed' });
    expect(requests[1].data).toBe(picture);
    expect(sizes).toEqual([0, 1, picture.size]);
    expect(getState().profile.users.andy.uploadingProfilePicture).toMatchObject({ isFetching: false, uploaded: true });
  });

  it('shows that a picture was not uploaded', async () => {
    expect(await dispatch(uploadProfilePicture('andy', picture))).toBeNull();
    expect(getState().profile.users.andy.uploadingProfilePicture).toMatchObject({
      isFetching: false,
      uploaded: false,
      serverError: UNEXPECTED_ERROR
    });
  });
});
