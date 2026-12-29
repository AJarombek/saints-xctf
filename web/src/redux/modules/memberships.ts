/**
 * Group and team membership redux module which follows the ducks pattern.
 * @author Andrew Jarombek
 * @since 8/11/2020
 */

import { api } from '../../datasources/apiRequest';
import type { Dispatch } from 'redux';
import type { GroupMember, GroupMembers, MembershipsState } from '../types';
import moment from 'moment';
import type { AppThunk } from '../store';
import type { ApiError } from '../../datasources/apiRequest';
import { replaceEntry } from '../../utils/replaceEntry';

// Actions
const GET_GROUP_MEMBERSHIPS_REQUEST = 'saints-xctf-web/memberships/GET_GROUP_MEMBERSHIPS_REQUEST';
const GET_GROUP_MEMBERSHIPS_SUCCESS = 'saints-xctf-web/memberships/GET_GROUP_MEMBERSHIPS_SUCCESS';
const GET_GROUP_MEMBERSHIPS_FAILURE = 'saints-xctf-web/memberships/GET_GROUP_MEMBERSHIPS_FAILURE';
const PUT_GROUP_MEMBERSHIP_REQUEST = 'saints-xctf-web/memberships/PUT_GROUP_MEMBERSHIP_REQUEST';
const PUT_GROUP_MEMBERSHIP_SUCCESS = 'saints-xctf-web/memberships/PUT_GROUP_MEMBERSHIP_SUCCESS';
const PUT_GROUP_MEMBERSHIP_FAILURE = 'saints-xctf-web/memberships/PUT_GROUP_MEMBERSHIP_FAILURE';
const DELETE_GROUP_MEMBERSHIP_REQUEST = 'saints-xctf-web/memberships/DELETE_GROUP_MEMBERSHIP_REQUEST';
const DELETE_GROUP_MEMBERSHIP_SUCCESS = 'saints-xctf-web/memberships/DELETE_GROUP_MEMBERSHIP_SUCCESS';
const DELETE_GROUP_MEMBERSHIP_FAILURE = 'saints-xctf-web/memberships/DELETE_GROUP_MEMBERSHIP_FAILURE';

// Action Types
interface GetGroupMembershipsRequestAction {
  type: typeof GET_GROUP_MEMBERSHIPS_REQUEST;
}

interface GetGroupMembershipsSuccessAction {
  type: typeof GET_GROUP_MEMBERSHIPS_SUCCESS;
  memberships: GroupMember[];
}

interface GetGroupMembershipsFailureAction {
  type: typeof GET_GROUP_MEMBERSHIPS_FAILURE;
  serverError: string;
}

interface PutGroupMembershipRequestAction {
  type: typeof PUT_GROUP_MEMBERSHIP_REQUEST;
  groupId: number;
  username: string;
}

interface PutGroupMembershipSuccessAction {
  type: typeof PUT_GROUP_MEMBERSHIP_SUCCESS;
  groupId: number;
  username: string;
}

interface PutGroupMembershipFailureAction {
  type: typeof PUT_GROUP_MEMBERSHIP_FAILURE;
  groupId: number;
  username: string;
  serverError: string;
}

interface DeleteGroupMembershipRequestAction {
  type: typeof DELETE_GROUP_MEMBERSHIP_REQUEST;
  groupId: number;
  username: string;
}

interface DeleteGroupMembershipSuccessAction {
  type: typeof DELETE_GROUP_MEMBERSHIP_SUCCESS;
  groupId: number;
  username: string;
}

interface DeleteGroupMembershipFailureAction {
  type: typeof DELETE_GROUP_MEMBERSHIP_FAILURE;
  groupId: number;
  username: string;
  serverError: string;
}

type MembershipsActionTypes =
  | GetGroupMembershipsRequestAction
  | GetGroupMembershipsSuccessAction
  | GetGroupMembershipsFailureAction
  | PutGroupMembershipRequestAction
  | PutGroupMembershipSuccessAction
  | PutGroupMembershipFailureAction
  | DeleteGroupMembershipRequestAction
  | DeleteGroupMembershipSuccessAction
  | DeleteGroupMembershipFailureAction;

// Reducer
const initialState: MembershipsState = {
  groups: {} as GroupMembers,
  updateMemberships: {},
  deleteMemberships: {},
};

export default function reducer(
  state: MembershipsState = initialState,
  action: MembershipsActionTypes,
): MembershipsState {
  switch (action.type) {
    case GET_GROUP_MEMBERSHIPS_REQUEST:
      return {
        ...state,
        groups: {
          isFetching: true,
          lastUpdated: moment().unix(),
          items: null,
        },
      };
    case GET_GROUP_MEMBERSHIPS_SUCCESS:
      return {
        ...state,
        groups: {
          isFetching: false,
          lastUpdated: moment().unix(),
          items: action.memberships,
          serverError: null,
        },
      };
    case GET_GROUP_MEMBERSHIPS_FAILURE:
      return {
        ...state,
        groups: {
          isFetching: false,
          lastUpdated: moment().unix(),
          items: null,
          serverError: action.serverError,
        },
      };
    case PUT_GROUP_MEMBERSHIP_REQUEST:
      return replaceEntry(state, 'updateMemberships', action.groupId, {
        ...state.updateMemberships[action.groupId],
        [action.username]: { isFetching: true, lastUpdated: moment().unix() },
      });
    case PUT_GROUP_MEMBERSHIP_SUCCESS:
      return replaceEntry(state, 'updateMemberships', action.groupId, {
        ...state.updateMemberships[action.groupId],
        [action.username]: { isFetching: false, lastUpdated: moment().unix(), updated: true },
      });
    case PUT_GROUP_MEMBERSHIP_FAILURE:
      return replaceEntry(state, 'updateMemberships', action.groupId, {
        ...state.updateMemberships[action.groupId],
        [action.username]: {
          isFetching: false,
          lastUpdated: moment().unix(),
          updated: false,
          serverError: action.serverError,
        },
      });
    case DELETE_GROUP_MEMBERSHIP_REQUEST:
      return replaceEntry(state, 'deleteMemberships', action.groupId, {
        ...state.deleteMemberships[action.groupId],
        [action.username]: { isFetching: true, lastUpdated: moment().unix() },
      });
    case DELETE_GROUP_MEMBERSHIP_SUCCESS:
      return replaceEntry(state, 'deleteMemberships', action.groupId, {
        ...state.deleteMemberships[action.groupId],
        [action.username]: { isFetching: false, lastUpdated: moment().unix(), deleted: true },
      });
    case DELETE_GROUP_MEMBERSHIP_FAILURE:
      return replaceEntry(state, 'deleteMemberships', action.groupId, {
        ...state.deleteMemberships[action.groupId],
        [action.username]: {
          isFetching: false,
          lastUpdated: moment().unix(),
          deleted: false,
          serverError: action.serverError,
        },
      });
    default:
      return state;
  }
}

// Action Creators
export function getGroupMembershipsRequest(): GetGroupMembershipsRequestAction {
  return {
    type: GET_GROUP_MEMBERSHIPS_REQUEST,
  };
}

export function getGroupMembershipsSuccess(memberships: GroupMember[]): GetGroupMembershipsSuccessAction {
  return {
    type: GET_GROUP_MEMBERSHIPS_SUCCESS,
    memberships,
  };
}

export function getGroupMembershipsFailure(serverError: string): GetGroupMembershipsFailureAction {
  return {
    type: GET_GROUP_MEMBERSHIPS_FAILURE,
    serverError,
  };
}

export function putGroupMembershipRequest(groupId: number, username: string): PutGroupMembershipRequestAction {
  return {
    type: PUT_GROUP_MEMBERSHIP_REQUEST,
    groupId,
    username,
  };
}

export function putGroupMembershipSuccess(groupId: number, username: string): PutGroupMembershipSuccessAction {
  return {
    type: PUT_GROUP_MEMBERSHIP_SUCCESS,
    groupId,
    username,
  };
}

export function putGroupMembershipFailure(
  groupId: number,
  username: string,
  serverError: string,
): PutGroupMembershipFailureAction {
  return {
    type: PUT_GROUP_MEMBERSHIP_FAILURE,
    groupId,
    username,
    serverError,
  };
}

export function deleteGroupMembershipRequest(groupId: number, username: string): DeleteGroupMembershipRequestAction {
  return {
    type: DELETE_GROUP_MEMBERSHIP_REQUEST,
    groupId,
    username,
  };
}

export function deleteGroupMembershipSuccess(groupId: number, username: string): DeleteGroupMembershipSuccessAction {
  return {
    type: DELETE_GROUP_MEMBERSHIP_SUCCESS,
    groupId,
    username,
  };
}

export function deleteGroupMembershipFailure(
  groupId: number,
  username: string,
  serverError: string,
): DeleteGroupMembershipFailureAction {
  return {
    type: DELETE_GROUP_MEMBERSHIP_FAILURE,
    groupId,
    username,
    serverError,
  };
}

export function getGroupMemberships(username: string): AppThunk<Promise<void>, MembershipsState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getGroupMembershipsRequest());

    try {
      const response = await api.get(`users/groups/${username}`);
      const { groups } = response.data;

      dispatch(getGroupMembershipsSuccess(groups));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getGroupMembershipsFailure(serverError));
    }
  };
}

export function updateGroupMembership(
  groupMember: { user: string; status: string },
  groupId: number,
  username: string,
): AppThunk<Promise<boolean>, MembershipsState> {
  return async function (dispatch: Dispatch): Promise<boolean> {
    dispatch(putGroupMembershipRequest(groupId, username));

    try {
      await api.put(`groups/members/${groupId}/${username}`, groupMember);
      dispatch(putGroupMembershipSuccess(groupId, username));
      return true;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(putGroupMembershipFailure(groupId, username, serverError));

      return false;
    }
  };
}

export function deleteGroupMembership(groupId: number, username: string): AppThunk<Promise<boolean>, MembershipsState> {
  return async function (dispatch: Dispatch): Promise<boolean> {
    dispatch(deleteGroupMembershipRequest(groupId, username));

    try {
      await api.delete(`groups/members/${groupId}/${username}`);
      dispatch(deleteGroupMembershipSuccess(groupId, username));
      return true;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(deleteGroupMembershipFailure(groupId, username, serverError));

      return false;
    }
  };
}
