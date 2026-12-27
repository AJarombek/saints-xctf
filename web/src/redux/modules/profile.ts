/**
 * Profile redux module which follows the ducks pattern.
 * @author Andrew Jarombek
 * @since 9/9/2020
 */

import { api } from '../../datasources/apiRequest';
import { fn } from '../../datasources/fnRequest';
import moment from 'moment';
import type { Dispatch } from 'redux';
import type { Flair, ProfileState, TeamGroupMapping, TeamMembership, User, UserDetails, Stats } from '../types';
import type { AppThunk } from '../store';
import type { AxiosProgressEvent } from 'axios';
import type { ApiError } from '../../datasources/apiRequest';
import { timeout } from '../../utils/timeout';
import { s3 } from '../../datasources/s3Request';

// Actions
const GET_USER_REQUEST = 'saints-xctf-web/profile/GET_USER_REQUEST';
const GET_USER_SUCCESS = 'saints-xctf-web/profile/GET_USER_SUCCESS';
const GET_USER_FAILURE = 'saints-xctf-web/profile/GET_USER_FAILURE';
const PUT_USER_REQUEST = 'saints-xctf-web/profile/PUT_USER_REQUEST';
const PUT_USER_SUCCESS = 'saints-xctf-web/profile/PUT_USER_SUCCESS';
const PUT_USER_FAILURE = 'saints-xctf-web/profile/PUT_USER_FAILURE';
const SET_USER = 'saints-xctf-web/profile/SET_USER';
const GET_USER_FLAIR_REQUEST = 'saints-xctf-web/profile/GET_USER_FLAIR_REQUEST';
const GET_USER_FLAIR_SUCCESS = 'saints-xctf-web/profile/GET_USER_FLAIR_SUCCESS';
const GET_USER_FLAIR_FAILURE = 'saints-xctf-web/profile/GET_USER_FLAIR_FAILURE';
const GET_USER_STATS_REQUEST = 'saints-xctf-web/profile/GET_USER_STATS_REQUEST';
const GET_USER_STATS_SUCCESS = 'saints-xctf-web/profile/GET_USER_STATS_SUCCESS';
const GET_USER_STATS_FAILURE = 'saints-xctf-web/profile/GET_USER_STATS_FAILURE';
const POST_PROFILE_PICTURE_REQUEST = 'saints-xctf-web/profile/POST_PROFILE_PICTURE_REQUEST';
const POST_PROFILE_PICTURE_PROGRESS = 'saints-xctf-web/profile/POST_PROFILE_PICTURE_PROGRESS';
const POST_PROFILE_PICTURE_SUCCESS = 'saints-xctf-web/profile/POST_PROFILE_PICTURE_SUCCESS';
const POST_PROFILE_PICTURE_FAILURE = 'saints-xctf-web/profile/POST_PROFILE_PICTURE_FAILURE';
const GET_USER_MEMBERSHIPS_REQUEST = 'saints-xctf-web/profile/GET_USER_MEMBERSHIPS_REQUEST';
const GET_USER_MEMBERSHIPS_SUCCESS = 'saints-xctf-web/profile/GET_USER_MEMBERSHIPS_SUCCESS';
const GET_USER_MEMBERSHIPS_FAILURE = 'saints-xctf-web/profile/GET_USER_MEMBERSHIPS_FAILURE';
const PUT_USER_MEMBERSHIPS_REQUEST = 'saints-xctf-web/profile/PUT_USER_MEMBERSHIPS_REQUEST';
const PUT_USER_MEMBERSHIPS_SUCCESS = 'saints-xctf-web/profile/PUT_USER_MEMBERSHIPS_SUCCESS';
const PUT_USER_MEMBERSHIPS_FAILURE = 'saints-xctf-web/profile/PUT_USER_MEMBERSHIPS_FAILURE';

// Action Types

interface GetUserRequestAction {
  type: typeof GET_USER_REQUEST;
  username: string;
}

interface GetUserSuccessAction {
  type: typeof GET_USER_SUCCESS;
  username: string;
  user: User;
}

interface GetUserFailureAction {
  type: typeof GET_USER_FAILURE;
  username: string;
  serverError: string;
}

interface PutUserRequestAction {
  type: typeof PUT_USER_REQUEST;
  username: string;
}

interface PutUserSuccessAction {
  type: typeof PUT_USER_SUCCESS;
  username: string;
  user: User;
}

interface PutUserFailureAction {
  type: typeof PUT_USER_FAILURE;
  username: string;
  serverError: string;
}

interface SetUserAction {
  type: typeof SET_USER;
  user: User;
}

interface GetUserFlairRequestAction {
  type: typeof GET_USER_FLAIR_REQUEST;
  username: string;
}

interface GetUserFlairSuccessAction {
  type: typeof GET_USER_FLAIR_SUCCESS;
  username: string;
  flair: Flair[];
}

interface GetUserFlairFailureAction {
  type: typeof GET_USER_FLAIR_FAILURE;
  username: string;
  serverError: string;
}

interface GetUserStatsRequestAction {
  type: typeof GET_USER_STATS_REQUEST;
  username: string;
}

interface GetUserStatsSuccessAction {
  type: typeof GET_USER_STATS_SUCCESS;
  username: string;
  stats: Stats[];
}

interface GetUserStatsFailureAction {
  type: typeof GET_USER_STATS_FAILURE;
  username: string;
  serverError: string;
}

interface PostProfilePictureRequestAction {
  type: typeof POST_PROFILE_PICTURE_REQUEST;
  username: string;
  totalSize: number;
}

interface PostProfilePictureProgressAction {
  type: typeof POST_PROFILE_PICTURE_PROGRESS;
  username: string;
  totalSize: number;
  uploadedSize: number;
}

interface PostProfilePictureSuccessAction {
  type: typeof POST_PROFILE_PICTURE_SUCCESS;
  username: string;
  totalSize: number;
}

interface PostProfilePictureFailureAction {
  type: typeof POST_PROFILE_PICTURE_FAILURE;
  username: string;
  serverError: string;
}

interface GetUserMembershipsRequestAction {
  type: typeof GET_USER_MEMBERSHIPS_REQUEST;
  username: string;
}

interface GetUserMembershipsSuccessAction {
  type: typeof GET_USER_MEMBERSHIPS_SUCCESS;
  username: string;
  memberships: TeamMembership[];
}

interface GetUserMembershipsFailureAction {
  type: typeof GET_USER_MEMBERSHIPS_FAILURE;
  username: string;
  serverError: string;
}

interface PutUserMembershipsRequestAction {
  type: typeof PUT_USER_MEMBERSHIPS_REQUEST;
  username: string;
}

interface PutUserMembershipsSuccessAction {
  type: typeof PUT_USER_MEMBERSHIPS_SUCCESS;
  username: string;
}

interface PutUserMembershipsFailureAction {
  type: typeof PUT_USER_MEMBERSHIPS_FAILURE;
  username: string;
  serverError: string;
}

type ProfileActionTypes =
  | GetUserRequestAction
  | GetUserSuccessAction
  | GetUserFailureAction
  | PutUserRequestAction
  | PutUserSuccessAction
  | PutUserFailureAction
  | SetUserAction
  | GetUserFlairRequestAction
  | GetUserFlairSuccessAction
  | GetUserFlairFailureAction
  | GetUserStatsRequestAction
  | GetUserStatsSuccessAction
  | GetUserStatsFailureAction
  | PostProfilePictureRequestAction
  | PostProfilePictureProgressAction
  | PostProfilePictureSuccessAction
  | PostProfilePictureFailureAction
  | GetUserMembershipsRequestAction
  | GetUserMembershipsSuccessAction
  | GetUserMembershipsFailureAction
  | PutUserMembershipsRequestAction
  | PutUserMembershipsSuccessAction
  | PutUserMembershipsFailureAction;

// Reducer
const initialState: ProfileState = {
  users: {},
};

/**
 * Replace some of the details of one user, and keep the user's other details and all other users as they are.
 * @param state The state before the action.
 * @param username The username of the user to update.
 * @param changes The details to replace.
 * @return The state after the action.
 */
function updateUser(state: ProfileState, username: string, changes: UserDetails): ProfileState {
  return { ...state, users: { ...state.users, [username]: { ...state.users[username], ...changes } } };
}

export default function reducer(state = initialState, action: ProfileActionTypes): ProfileState {
  switch (action.type) {
    case GET_USER_REQUEST:
      return updateUser(state, action.username, { user: { isFetching: true, lastUpdated: moment().unix() } });
    case GET_USER_SUCCESS:
      return updateUser(state, action.username, {
        user: { isFetching: false, lastUpdated: moment().unix(), ...action.user },
      });
    case GET_USER_FAILURE:
      return updateUser(state, action.username, {
        user: { isFetching: false, lastUpdated: moment().unix(), serverError: action.serverError },
      });
    case PUT_USER_REQUEST:
      return updateUser(state, action.username, { updating: { isFetching: true, lastUpdated: moment().unix() } });
    case PUT_USER_SUCCESS:
      return updateUser(state, action.username, {
        updating: { isFetching: false, lastUpdated: moment().unix(), updated: true },
        user: { isFetching: false, lastUpdated: moment().unix(), ...action.user },
      });
    case PUT_USER_FAILURE:
      return updateUser(state, action.username, {
        updating: { isFetching: false, lastUpdated: moment().unix(), serverError: action.serverError },
      });
    case SET_USER:
      return updateUser(state, action.user.username, {
        user: { ...action.user, isFetching: false, lastUpdated: moment().unix() },
      });
    case GET_USER_FLAIR_REQUEST:
      return updateUser(state, action.username, { flair: { isFetching: true, lastUpdated: moment().unix() } });
    case GET_USER_FLAIR_SUCCESS:
      return updateUser(state, action.username, {
        flair: { isFetching: false, lastUpdated: moment().unix(), items: action.flair },
      });
    case GET_USER_FLAIR_FAILURE:
      return updateUser(state, action.username, {
        flair: { isFetching: false, lastUpdated: moment().unix(), serverError: action.serverError },
      });
    case GET_USER_STATS_REQUEST:
      return updateUser(state, action.username, { stats: { isFetching: true, lastUpdated: moment().unix() } });
    case GET_USER_STATS_SUCCESS:
      return updateUser(state, action.username, {
        stats: { isFetching: false, lastUpdated: moment().unix(), ...action.stats },
      });
    case GET_USER_STATS_FAILURE:
      return updateUser(state, action.username, {
        stats: { isFetching: false, lastUpdated: moment().unix(), serverError: action.serverError },
      });
    case POST_PROFILE_PICTURE_REQUEST:
      return updateUser(state, action.username, {
        uploadingProfilePicture: {
          isFetching: true,
          lastUpdated: moment().unix(),
          uploadedSize: 0,
          totalSize: action.totalSize,
        },
      });
    case POST_PROFILE_PICTURE_PROGRESS:
      return updateUser(state, action.username, {
        uploadingProfilePicture: {
          isFetching: true,
          lastUpdated: moment().unix(),
          uploadedSize: action.uploadedSize,
          totalSize: action.totalSize,
        },
      });
    case POST_PROFILE_PICTURE_SUCCESS:
      return updateUser(state, action.username, {
        uploadingProfilePicture: {
          isFetching: false,
          lastUpdated: moment().unix(),
          uploaded: true,
          uploadedSize: action.totalSize,
          totalSize: action.totalSize,
        },
      });
    case POST_PROFILE_PICTURE_FAILURE:
      return updateUser(state, action.username, {
        uploadingProfilePicture: {
          isFetching: false,
          lastUpdated: moment().unix(),
          uploaded: false,
          serverError: action.serverError,
        },
      });
    case GET_USER_MEMBERSHIPS_REQUEST:
      return updateUser(state, action.username, { memberships: { isFetching: true, lastUpdated: moment().unix() } });
    case GET_USER_MEMBERSHIPS_SUCCESS:
      return updateUser(state, action.username, {
        memberships: { isFetching: false, lastUpdated: moment().unix(), teams: action.memberships },
      });
    case GET_USER_MEMBERSHIPS_FAILURE:
      return updateUser(state, action.username, {
        memberships: { isFetching: false, lastUpdated: moment().unix(), serverError: action.serverError },
      });
    case PUT_USER_MEMBERSHIPS_REQUEST:
      return updateUser(state, action.username, {
        updateMemberships: { isFetching: true, lastUpdated: moment().unix() },
      });
    case PUT_USER_MEMBERSHIPS_SUCCESS:
      return updateUser(state, action.username, {
        updateMemberships: { isFetching: false, lastUpdated: moment().unix(), updated: true },
      });
    case PUT_USER_MEMBERSHIPS_FAILURE:
      return updateUser(state, action.username, {
        updateMemberships: {
          isFetching: false,
          lastUpdated: moment().unix(),
          updated: false,
          serverError: action.serverError,
        },
      });
    default:
      return state;
  }
}

// Action Creators
export function getUserRequest(username: string): GetUserRequestAction {
  return {
    type: GET_USER_REQUEST,
    username,
  };
}

export function getUserSuccess(username: string, user: User): GetUserSuccessAction {
  return {
    type: GET_USER_SUCCESS,
    username,
    user,
  };
}

export function getUserFailure(username: string, serverError: string): GetUserFailureAction {
  return {
    type: GET_USER_FAILURE,
    username,
    serverError,
  };
}

export function putUserRequest(username: string): PutUserRequestAction {
  return {
    type: PUT_USER_REQUEST,
    username,
  };
}

export function putUserSuccess(username: string, user: User): PutUserSuccessAction {
  return {
    type: PUT_USER_SUCCESS,
    username,
    user,
  };
}

export function putUserFailure(username: string, serverError: string): PutUserFailureAction {
  return {
    type: PUT_USER_FAILURE,
    username,
    serverError,
  };
}

export function setUser(user: User): SetUserAction {
  return {
    type: SET_USER,
    user,
  };
}

export function getUserFlairRequest(username: string): GetUserFlairRequestAction {
  return {
    type: GET_USER_FLAIR_REQUEST,
    username,
  };
}

export function getUserFlairSuccess(username: string, flair: Flair[]): GetUserFlairSuccessAction {
  return {
    type: GET_USER_FLAIR_SUCCESS,
    username,
    flair,
  };
}

export function getUserFlairFailure(username: string, serverError: string): GetUserFlairFailureAction {
  return {
    type: GET_USER_FLAIR_FAILURE,
    username,
    serverError,
  };
}

export function getUserStatsRequest(username: string): GetUserStatsRequestAction {
  return {
    type: GET_USER_STATS_REQUEST,
    username,
  };
}

export function getUserStatsSuccess(username: string, stats: Stats[]): GetUserStatsSuccessAction {
  return {
    type: GET_USER_STATS_SUCCESS,
    username,
    stats,
  };
}

export function getUserStatsFailure(username: string, serverError: string): GetUserStatsFailureAction {
  return {
    type: GET_USER_STATS_FAILURE,
    username,
    serverError,
  };
}

export function postProfilePictureRequest(username: string, totalSize: number): PostProfilePictureRequestAction {
  return {
    type: POST_PROFILE_PICTURE_REQUEST,
    username,
    totalSize,
  };
}

export function postProfilePictureProgress(
  username: string,
  totalSize: number,
  uploadedSize: number,
): PostProfilePictureProgressAction {
  return {
    type: POST_PROFILE_PICTURE_PROGRESS,
    username,
    totalSize,
    uploadedSize,
  };
}

export function postProfilePictureSuccess(username: string, totalSize: number): PostProfilePictureSuccessAction {
  return {
    type: POST_PROFILE_PICTURE_SUCCESS,
    username,
    totalSize,
  };
}

export function postProfilePictureFailure(username: string, serverError: string): PostProfilePictureFailureAction {
  return {
    type: POST_PROFILE_PICTURE_FAILURE,
    username,
    serverError,
  };
}

export function getUserMembershipsRequest(username: string): GetUserMembershipsRequestAction {
  return {
    type: GET_USER_MEMBERSHIPS_REQUEST,
    username,
  };
}

export function getUserMembershipsSuccess(
  username: string,
  memberships: TeamMembership[],
): GetUserMembershipsSuccessAction {
  return {
    type: GET_USER_MEMBERSHIPS_SUCCESS,
    username,
    memberships,
  };
}

export function getUserMembershipsFailure(username: string, serverError: string): GetUserMembershipsFailureAction {
  return {
    type: GET_USER_MEMBERSHIPS_FAILURE,
    username,
    serverError,
  };
}

export function putUserMembershipsRequest(username: string): PutUserMembershipsRequestAction {
  return {
    type: PUT_USER_MEMBERSHIPS_REQUEST,
    username,
  };
}

export function putUserMembershipsSuccess(username: string): PutUserMembershipsSuccessAction {
  return {
    type: PUT_USER_MEMBERSHIPS_SUCCESS,
    username,
  };
}

export function putUserMembershipsFailure(username: string, serverError: string): PutUserMembershipsFailureAction {
  return {
    type: PUT_USER_MEMBERSHIPS_FAILURE,
    username,
    serverError,
  };
}

export function getUser(username: string): AppThunk<Promise<void>, ProfileState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getUserRequest(username));

    try {
      const response = await api.get(`users/${username}`);
      const { user } = response.data;

      dispatch(getUserSuccess(username, user));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getUserFailure(username, serverError));
    }
  };
}

export function putUser(user: User): AppThunk<Promise<User>, ProfileState> {
  return async function (dispatch: Dispatch): Promise<User> {
    dispatch(putUserRequest(user.username));

    try {
      const response = await api.put(`users/${user.username}`, user);
      const { user: updatedUser } = response.data;

      dispatch(putUserSuccess(user.username, updatedUser));

      localStorage.setItem('user', JSON.stringify(updatedUser));

      return updatedUser;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(putUserFailure(user.username, serverError));

      return null;
    }
  };
}

export function getUserFlair(username: string): AppThunk<Promise<void>, ProfileState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getUserFlairRequest(username));

    try {
      const response = await api.get(`users/flair/${username}`);
      const { flair } = response.data;

      dispatch(getUserFlairSuccess(username, flair));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getUserFlairFailure(username, serverError));
    }
  };
}

export function getUserStats(username: string): AppThunk<Promise<void>, ProfileState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getUserStatsRequest(username));

    try {
      const response = await api.get(`users/statistics/${username}`);
      const { stats } = response.data;

      dispatch(getUserStatsSuccess(username, stats));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred retrieving user statistics.';

      dispatch(getUserStatsFailure(username, serverError));
    }
  };
}

export function uploadProfilePicture(username: string, file: File): AppThunk<Promise<string>, ProfileState> {
  return async function (dispatch: Dispatch): Promise<string> {
    dispatch(postProfilePictureRequest(username, file.size));

    try {
      const signedUrlResponse = await fn.post('/uasset/signed-url/user', { username, contentType: file.type });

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
          dispatch(postProfilePictureProgress(username, totalSize, uploadedSize));
        },
        headers: {
          'Content-Type': file.type,
        },
      };

      const s3UploadUrl = uploadUrl.replace('https://s3.amazonaws.com/', '');
      await s3.put(s3UploadUrl, data, options);

      dispatch(postProfilePictureSuccess(username, file.size));

      const keyPath = key.split('/');
      return keyPath[keyPath.length - 1];
    } catch {
      const serverError = 'An unexpected error occurred.';

      dispatch(postProfilePictureFailure(username, serverError));
      return null;
    }
  };
}

export function getUserMemberships(username: string): AppThunk<Promise<TeamMembership[]>, ProfileState> {
  return async function (dispatch: Dispatch): Promise<TeamMembership[]> {
    dispatch(getUserMembershipsRequest(username));

    try {
      const response = await api.get(`users/memberships/${username}`);
      const { memberships } = response.data;

      dispatch(getUserMembershipsSuccess(username, memberships));
      return memberships;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getUserMembershipsFailure(username, serverError));

      return null;
    }
  };
}

export function updateUserMemberships(
  username: string,
  teamsJoined: string[],
  teamsLeft: string[],
  groupsJoined: TeamGroupMapping[],
  groupsLeft: TeamGroupMapping[],
): AppThunk<Promise<boolean>, ProfileState> {
  return async function (dispatch: Dispatch): Promise<boolean> {
    dispatch(putUserMembershipsRequest(username));

    try {
      const response = await api.put(`users/memberships/${username}`, {
        teams_joined: teamsJoined,
        teams_left: teamsLeft,
        groups_joined: groupsJoined,
        groups_left: groupsLeft,
      });

      dispatch(putUserMembershipsSuccess(username));
      return response.data.updated;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(putUserMembershipsFailure(username, serverError));
      return false;
    }
  };
}
