/**
 * Groups redux module which follows the ducks pattern.
 * @author Andrew Jarombek
 * @since 11/7/2021
 */

import { api } from '../../datasources/apiRequest';
import moment from 'moment';
import type {
  Group,
  GroupMeta,
  GroupState,
  LeaderboardInterval,
  LeaderboardItem,
  MemberDetails,
  Stats,
  Team,
} from '../types';
import type { Dispatch } from 'redux';
import { fn } from '../../datasources/fnRequest';
import type { AppThunk } from '../store';
import type { AxiosProgressEvent } from 'axios';
import type { ApiError } from '../../datasources/apiRequest';
import { timeout } from '../../utils/timeout';
import { s3 } from '../../datasources/s3Request';

// Actions
const GET_GROUP_REQUEST = 'saints-xctf-web/groups/GET_GROUP_REQUEST';
const GET_GROUP_SUCCESS = 'saints-xctf-web/groups/GET_GROUP_SUCCESS';
const GET_GROUP_FAILURE = 'saints-xctf-web/groups/GET_GROUP_FAILURE';
const GET_GROUP_MEMBERS_REQUEST = 'saints-xctf-web/groups/GET_GROUP_MEMBERS_REQUEST';
const GET_GROUP_MEMBERS_SUCCESS = 'saints-xctf-web/groups/GET_GROUP_MEMBERS_SUCCESS';
const GET_GROUP_MEMBERS_FAILURE = 'saints-xctf-web/groups/GET_GROUP_MEMBERS_FAILURE';
const GET_GROUP_STATS_REQUEST = 'saints-xctf-web/groups/GET_GROUP_STATS_REQUEST';
const GET_GROUP_STATS_SUCCESS = 'saints-xctf-web/groups/GET_GROUP_STATS_SUCCESS';
const GET_GROUP_STATS_FAILURE = 'saints-xctf-web/groups/GET_GROUP_STATS_FAILURE';
const GET_GROUP_LEADERBOARD_REQUEST = 'saints-xctf-web/groups/GET_GROUP_LEADERBOARD_REQUEST';
const GET_GROUP_LEADERBOARD_SUCCESS = 'saints-xctf-web/groups/GET_GROUP_LEADERBOARD_SUCCESS';
const GET_GROUP_LEADERBOARD_FAILURE = 'saints-xctf-web/groups/GET_GROUP_LEADERBOARD_FAILURE';
const GET_GROUP_TEAM_REQUEST = 'saints-xctf-web/groups/GET_GROUP_TEAM_REQUEST';
const GET_GROUP_TEAM_SUCCESS = 'saints-xctf-web/groups/GET_GROUP_TEAM_SUCCESS';
const GET_GROUP_TEAM_FAILURE = 'saints-xctf-web/groups/GET_GROUP_TEAM_FAILURE';
const POST_GROUP_PICTURE_REQUEST = 'saints-xctf-web/groups/POST_GROUP_PICTURE_REQUEST';
const POST_GROUP_PICTURE_PROGRESS = 'saints-xctf-web/groups/POST_GROUP_PICTURE_PROGRESS';
const POST_GROUP_PICTURE_SUCCESS = 'saints-xctf-web/groups/POST_GROUP_PICTURE_SUCCESS';
const POST_GROUP_PICTURE_FAILURE = 'saints-xctf-web/groups/POST_GROUP_PICTURE_FAILURE';
const PUT_GROUP_REQUEST = 'saints-xctf-web/groups/PUT_GROUP_REQUEST';
const PUT_GROUP_SUCCESS = 'saints-xctf-web/groups/PUT_GROUP_SUCCESS';
const PUT_GROUP_FAILURE = 'saints-xctf-web/groups/PUT_GROUP_FAILURE';

// Action Types

interface GetGroupRequestAction {
  type: typeof GET_GROUP_REQUEST;
  groupId: number;
}

interface GetGroupSuccessAction {
  type: typeof GET_GROUP_SUCCESS;
  group: Group;
  groupId: number;
}

interface GetGroupFailureAction {
  type: typeof GET_GROUP_FAILURE;
  serverError: string;
  groupId: number;
}

interface GetGroupMembersRequestAction {
  type: typeof GET_GROUP_MEMBERS_REQUEST;
  groupId: number;
}

interface GetGroupMembersSuccessAction {
  type: typeof GET_GROUP_MEMBERS_SUCCESS;
  members: MemberDetails[];
  groupId: number;
}

interface GetGroupMembersFailureAction {
  type: typeof GET_GROUP_MEMBERS_FAILURE;
  serverError: string;
  groupId: number;
}

interface GetGroupStatsRequestAction {
  type: typeof GET_GROUP_STATS_REQUEST;
  groupId: number;
}

interface GetGroupStatsSuccessAction {
  type: typeof GET_GROUP_STATS_SUCCESS;
  stats: Stats;
  groupId: number;
}

interface GetGroupStatsFailureAction {
  type: typeof GET_GROUP_STATS_FAILURE;
  serverError: string;
  groupId: number;
}

interface GetGroupLeaderboardRequestAction {
  type: typeof GET_GROUP_LEADERBOARD_REQUEST;
  groupId: number;
  interval?: LeaderboardInterval;
}

interface GetGroupLeaderboardSuccessAction {
  type: typeof GET_GROUP_LEADERBOARD_SUCCESS;
  leaderboardItems: LeaderboardItem[];
  serverWarning: string;
  groupId: number;
  interval?: LeaderboardInterval;
}

interface GetGroupLeaderboardFailureAction {
  type: typeof GET_GROUP_LEADERBOARD_FAILURE;
  serverError: string;
  groupId: number;
  interval?: LeaderboardInterval;
}

interface GetGroupTeamRequestAction {
  type: typeof GET_GROUP_TEAM_REQUEST;
  groupId: number;
}

interface GetGroupTeamSuccessAction {
  type: typeof GET_GROUP_TEAM_SUCCESS;
  team: Team;
  groupId: number;
}

interface GetGroupTeamFailureAction {
  type: typeof GET_GROUP_TEAM_FAILURE;
  serverError: string;
  groupId: number;
}

interface PostGroupPictureRequestAction {
  type: typeof POST_GROUP_PICTURE_REQUEST;
  groupId: number;
}

interface PostGroupPictureProgressAction {
  type: typeof POST_GROUP_PICTURE_PROGRESS;
  groupId: number;
  totalSize: number;
  uploadedSize: number;
}

interface PostGroupPictureSuccessAction {
  type: typeof POST_GROUP_PICTURE_SUCCESS;
  groupId: number;
}

interface PostGroupPictureFailureAction {
  type: typeof POST_GROUP_PICTURE_FAILURE;
  groupId: number;
  serverError: string;
}

interface PutGroupRequestAction {
  type: typeof PUT_GROUP_REQUEST;
  groupId: number;
}

interface PutGroupSuccessAction {
  type: typeof PUT_GROUP_SUCCESS;
  groupId: number;
  group: Group;
}

interface PutGroupFailureAction {
  type: typeof PUT_GROUP_FAILURE;
  serverError: string;
  groupId: number;
}

type GroupActionTypes =
  | GetGroupRequestAction
  | GetGroupSuccessAction
  | GetGroupFailureAction
  | GetGroupMembersRequestAction
  | GetGroupMembersSuccessAction
  | GetGroupMembersFailureAction
  | GetGroupStatsRequestAction
  | GetGroupStatsSuccessAction
  | GetGroupStatsFailureAction
  | GetGroupLeaderboardRequestAction
  | GetGroupLeaderboardSuccessAction
  | GetGroupLeaderboardFailureAction
  | GetGroupTeamRequestAction
  | GetGroupTeamSuccessAction
  | GetGroupTeamFailureAction
  | PostGroupPictureRequestAction
  | PostGroupPictureProgressAction
  | PostGroupPictureSuccessAction
  | PostGroupPictureFailureAction
  | PutGroupRequestAction
  | PutGroupSuccessAction
  | PutGroupFailureAction;

// Reducer
const initialState: GroupState = {
  group: {},
  members: {},
  stats: {},
  leaderboards: {},
  team: {},
  uploadingGroupPicture: {},
  updating: {},
};

/**
 * Replace one group's entry in a part of the state, and keep all others as they are.
 * @param state The state before the action.
 * @param key The part of the state to update.
 * @param groupId The ID of the group that the entry belongs to.
 * @param entry The new entry. To keep fields of the previous entry, spread it into the new one.
 * @return The state after the action.
 */
function replaceEntry<K extends keyof GroupState>(
  state: GroupState,
  key: K,
  groupId: number,
  entry: GroupState[K][string],
): GroupState {
  return { ...state, [key]: { ...state[key], [groupId]: entry } };
}

export default function reducer(state = initialState, action: GroupActionTypes): GroupState {
  switch (action.type) {
    case GET_GROUP_REQUEST:
      return replaceEntry(state, 'group', action.groupId, {
        ...state.group[action.groupId],
        isFetching: true,
        lastUpdated: moment().unix(),
        serverError: null,
      });
    case GET_GROUP_SUCCESS:
      return replaceEntry(state, 'group', action.groupId, {
        ...state.group[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: null,
        ...action.group,
      });
    case GET_GROUP_FAILURE:
      return replaceEntry(state, 'group', action.groupId, {
        ...state.group[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: action.serverError,
      });
    case GET_GROUP_MEMBERS_REQUEST:
      return replaceEntry(state, 'members', action.groupId, {
        ...state.members[action.groupId],
        isFetching: true,
        lastUpdated: moment().unix(),
        serverError: null,
      });
    case GET_GROUP_MEMBERS_SUCCESS:
      return replaceEntry(state, 'members', action.groupId, {
        ...state.members[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: null,
        items: action.members,
      });
    case GET_GROUP_MEMBERS_FAILURE:
      return replaceEntry(state, 'members', action.groupId, {
        ...state.members[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: action.serverError,
      });
    case GET_GROUP_STATS_REQUEST:
      return replaceEntry(state, 'stats', action.groupId, {
        ...state.stats[action.groupId],
        isFetching: true,
        lastUpdated: moment().unix(),
        serverError: null,
      });
    case GET_GROUP_STATS_SUCCESS:
      return replaceEntry(state, 'stats', action.groupId, {
        ...state.stats[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: null,
        ...action.stats,
      });
    case GET_GROUP_STATS_FAILURE:
      return replaceEntry(state, 'stats', action.groupId, {
        ...state.stats[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: action.serverError,
      });
    case GET_GROUP_LEADERBOARD_REQUEST:
      return replaceEntry(state, 'leaderboards', action.groupId, {
        ...state.leaderboards[action.groupId],
        [action.interval]: { isFetching: true, lastUpdated: moment().unix(), serverError: null },
      });
    case GET_GROUP_LEADERBOARD_SUCCESS:
      return replaceEntry(state, 'leaderboards', action.groupId, {
        ...state.leaderboards[action.groupId],
        [action.interval]: {
          isFetching: false,
          lastUpdated: moment().unix(),
          serverError: null,
          serverWarning: action.serverWarning,
          items: action.leaderboardItems,
        },
      });
    case GET_GROUP_LEADERBOARD_FAILURE:
      return replaceEntry(state, 'leaderboards', action.groupId, {
        ...state.leaderboards[action.groupId],
        [action.interval]: { isFetching: false, lastUpdated: moment().unix(), serverError: action.serverError },
      });
    case GET_GROUP_TEAM_REQUEST:
      return replaceEntry(state, 'team', action.groupId, {
        ...state.team[action.groupId],
        isFetching: true,
        lastUpdated: moment().unix(),
        serverError: null,
      });
    case GET_GROUP_TEAM_SUCCESS:
      return replaceEntry(state, 'team', action.groupId, {
        ...state.team[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: null,
        ...action.team,
      });
    case GET_GROUP_TEAM_FAILURE:
      return replaceEntry(state, 'team', action.groupId, {
        ...state.team[action.groupId],
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: action.serverError,
      });
    case POST_GROUP_PICTURE_REQUEST:
      return replaceEntry(state, 'uploadingGroupPicture', action.groupId, {
        isFetching: true,
        lastUpdated: moment().unix(),
      });
    case POST_GROUP_PICTURE_PROGRESS:
      return replaceEntry(state, 'uploadingGroupPicture', action.groupId, {
        isFetching: true,
        lastUpdated: moment().unix(),
        uploadedSize: action.uploadedSize,
        totalSize: action.totalSize,
      });
    case POST_GROUP_PICTURE_SUCCESS:
      return replaceEntry(state, 'uploadingGroupPicture', action.groupId, {
        isFetching: false,
        lastUpdated: moment().unix(),
        uploaded: true,
      });
    case POST_GROUP_PICTURE_FAILURE:
      return replaceEntry(state, 'uploadingGroupPicture', action.groupId, {
        isFetching: false,
        lastUpdated: moment().unix(),
        uploaded: false,
        serverError: action.serverError,
      });
    case PUT_GROUP_REQUEST:
      return replaceEntry(state, 'updating', action.groupId, {
        isFetching: true,
        lastUpdated: moment().unix(),
        serverError: null,
      });
    case PUT_GROUP_SUCCESS: {
      const updated = replaceEntry(state, 'updating', action.groupId, {
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: null,
        updated: true,
      });
      return replaceEntry(updated, 'group', action.groupId, {
        isFetching: false,
        lastUpdated: moment().unix(),
        ...action.group,
      });
    }
    case PUT_GROUP_FAILURE:
      return replaceEntry(state, 'updating', action.groupId, {
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: action.serverError,
        updated: false,
      });
    default:
      return state;
  }
}

// Action Creators
export function getGroupRequest(groupId: number): GetGroupRequestAction {
  return {
    type: GET_GROUP_REQUEST,
    groupId,
  };
}

export function getGroupSuccess(group: Group, groupId: number): GetGroupSuccessAction {
  return {
    type: GET_GROUP_SUCCESS,
    group,
    groupId,
  };
}

export function getGroupFailure(serverError: string, groupId: number): GetGroupFailureAction {
  return {
    type: GET_GROUP_FAILURE,
    serverError,
    groupId,
  };
}

export function getGroupMembersRequest(groupId: number): GetGroupMembersRequestAction {
  return {
    type: GET_GROUP_MEMBERS_REQUEST,
    groupId,
  };
}

export function getGroupMembersSuccess(members: MemberDetails[], groupId: number): GetGroupMembersSuccessAction {
  return {
    type: GET_GROUP_MEMBERS_SUCCESS,
    members,
    groupId,
  };
}

export function getGroupMembersFailure(serverError: string, groupId: number): GetGroupMembersFailureAction {
  return {
    type: GET_GROUP_MEMBERS_FAILURE,
    serverError,
    groupId,
  };
}

export function getGroupStatsRequest(groupId: number): GetGroupStatsRequestAction {
  return {
    type: GET_GROUP_STATS_REQUEST,
    groupId,
  };
}

export function getGroupStatsSuccess(stats: Stats, groupId: number): GetGroupStatsSuccessAction {
  return {
    type: GET_GROUP_STATS_SUCCESS,
    stats,
    groupId,
  };
}

export function getGroupStatsFailure(serverError: string, groupId: number): GetGroupStatsFailureAction {
  return {
    type: GET_GROUP_STATS_FAILURE,
    serverError,
    groupId,
  };
}

export function getGroupLeaderboardRequest(
  groupId: number,
  interval: LeaderboardInterval,
): GetGroupLeaderboardRequestAction {
  return {
    type: GET_GROUP_LEADERBOARD_REQUEST,
    groupId,
    interval,
  };
}

export function getGroupLeaderboardSuccess(
  leaderboardItems: LeaderboardItem[],
  groupId: number,
  interval: LeaderboardInterval,
  serverWarning: string,
): GetGroupLeaderboardSuccessAction {
  return {
    type: GET_GROUP_LEADERBOARD_SUCCESS,
    leaderboardItems,
    groupId,
    interval,
    serverWarning,
  };
}

export function getGroupLeaderboardFailure(
  serverError: string,
  groupId: number,
  interval: LeaderboardInterval,
): GetGroupLeaderboardFailureAction {
  return {
    type: GET_GROUP_LEADERBOARD_FAILURE,
    serverError,
    groupId,
    interval,
  };
}

export function getGroupTeamRequest(groupId: number): GetGroupTeamRequestAction {
  return {
    type: GET_GROUP_TEAM_REQUEST,
    groupId,
  };
}

export function getGroupTeamSuccess(team: Team, groupId: number): GetGroupTeamSuccessAction {
  return {
    type: GET_GROUP_TEAM_SUCCESS,
    team,
    groupId,
  };
}

export function getGroupTeamFailure(serverError: string, groupId: number): GetGroupTeamFailureAction {
  return {
    type: GET_GROUP_TEAM_FAILURE,
    serverError,
    groupId,
  };
}

export function postGroupPictureRequest(groupId: number): PostGroupPictureRequestAction {
  return {
    type: POST_GROUP_PICTURE_REQUEST,
    groupId,
  };
}

export function postGroupPictureProgress(
  groupId: number,
  totalSize: number,
  uploadedSize: number,
): PostGroupPictureProgressAction {
  return {
    type: POST_GROUP_PICTURE_PROGRESS,
    groupId,
    totalSize,
    uploadedSize,
  };
}

export function postGroupPictureSuccess(groupId: number): PostGroupPictureSuccessAction {
  return {
    type: POST_GROUP_PICTURE_SUCCESS,
    groupId,
  };
}

export function postGroupPictureFailure(groupId: number, serverError: string): PostGroupPictureFailureAction {
  return {
    type: POST_GROUP_PICTURE_FAILURE,
    groupId,
    serverError,
  };
}

export function putGroupRequest(groupId: number): PutGroupRequestAction {
  return {
    type: PUT_GROUP_REQUEST,
    groupId,
  };
}

export function putGroupSuccess(groupId: number, group: Group): PutGroupSuccessAction {
  return {
    type: PUT_GROUP_SUCCESS,
    groupId,
    group,
  };
}

export function putGroupFailure(groupId: number, serverError: string): PutGroupFailureAction {
  return {
    type: PUT_GROUP_FAILURE,
    serverError,
    groupId,
  };
}

export function getGroup(groupId: number): AppThunk<Promise<void>, GroupState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getGroupRequest(groupId));

    try {
      const response = await api.get(`groups/${groupId}`);
      const { group } = response.data;

      dispatch(getGroupSuccess(group, groupId));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getGroupFailure(serverError, groupId));
    }
  };
}

export function getGroupMembers(groupId: number): AppThunk<Promise<void>, GroupState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getGroupMembersRequest(groupId));

    try {
      const response = await api.get(`groups/members/${groupId}`);
      const { group_members } = response.data;

      dispatch(getGroupMembersSuccess(group_members, groupId));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getGroupMembersFailure(serverError, groupId));
    }
  };
}

export function getGroupStats(groupId: number): AppThunk<Promise<void>, GroupState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getGroupStatsRequest(groupId));

    try {
      const response = await api.get(`groups/statistics/${groupId}`);
      const { stats } = response.data;

      dispatch(getGroupStatsSuccess(stats, groupId));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getGroupStatsFailure(serverError, groupId));
    }
  };
}

export function getGroupLeaderboard(
  groupId: number,
  interval: LeaderboardInterval = null,
): AppThunk<Promise<void>, GroupState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getGroupLeaderboardRequest(groupId, interval));

    try {
      const response = await api.get(`groups/leaderboard/${groupId}${interval === 'all' ? '' : `/${interval}`}`);
      const { leaderboard: leaderboardItems, warning: serverWarning } = response.data;

      dispatch(getGroupLeaderboardSuccess(leaderboardItems, groupId, interval, serverWarning));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred while retrieving the leaderboard.';

      dispatch(getGroupLeaderboardFailure(serverError, groupId, interval));
    }
  };
}

export function getGroupTeam(groupId: number): AppThunk<Promise<void>, GroupState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getGroupTeamRequest(groupId));

    try {
      const response = await api.get(`groups/team/${groupId}`);
      const { team } = response.data;

      dispatch(getGroupTeamSuccess(team, groupId));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getGroupTeamFailure(serverError, groupId));
    }
  };
}

export function uploadGroupPicture(groupId: number, file: File): AppThunk<Promise<string>, GroupState> {
  return async function (dispatch: Dispatch): Promise<string> {
    dispatch(postGroupPictureRequest(groupId));

    try {
      const signedUrlResponse = await fn.post('/uasset/signed-url/group', { groupId, contentType: file.type });

      const { key, uploadUrl }: { key: string; uploadUrl: string } = signedUrlResponse.data;

      const reader = new FileReader();
      reader.readAsDataURL(file);

      while (reader.readyState === reader.LOADING) {
        await timeout(100);
      }

      const image: string = reader.result as string;
      const binary = atob(image.split(',')[1]);

      const dataArray = [];
      for (let i = 0; i < binary.length; i++) {
        dataArray.push(binary.charCodeAt(i));
      }

      const data = new Blob([new Uint8Array(dataArray)], { type: file.type });

      const options = {
        onUploadProgress: (progressEvent: AxiosProgressEvent): void => {
          const { loaded: uploadedSize, total: totalSize } = progressEvent;
          dispatch(postGroupPictureProgress(groupId, totalSize, uploadedSize));
        },
        headers: {
          'Content-Type': file.type,
        },
      };

      const s3UploadUrl = uploadUrl.replace('https://s3.amazonaws.com/', '');
      await s3.put(s3UploadUrl, data, options);

      dispatch(postGroupPictureSuccess(groupId));

      const keyPath = key.split('/');
      return keyPath[keyPath.length - 1];
    } catch {
      const serverError = 'An unexpected error occurred.';

      dispatch(postGroupPictureFailure(groupId, serverError));
      return null;
    }
  };
}

export function putGroup(group: GroupMeta): AppThunk<Promise<Group>, GroupState> {
  return async function (dispatch: Dispatch): Promise<Group> {
    dispatch(putGroupRequest(group.id));

    try {
      const response = await api.put(`groups/${group.id}`, group);
      const { group: updatedGroup } = response.data;

      dispatch(putGroupSuccess(group.id, updatedGroup));
      return updatedGroup;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(putGroupFailure(group.id, serverError));

      return null;
    }
  };
}
