/**
 * Teams redux module which follows the ducks pattern.
 * @author Andrew Jarombek
 * @since 12/9/2020
 */

import { api } from '../../datasources/apiRequest';
import moment from 'moment';
import type { Group, Team, TeamState } from '../types';
import type { Dispatch } from 'redux';
import type { AppThunk } from '../store';
import type { ApiError } from '../../datasources/apiRequest';

// Actions
const GET_TEAM_GROUPS_REQUEST = 'saints-xctf-web/teams/GET_TEAM_GROUPS_REQUEST';
const GET_TEAM_GROUPS_SUCCESS = 'saints-xctf-web/teams/GET_TEAM_GROUPS_SUCCESS';
const GET_TEAM_GROUPS_FAILURE = 'saints-xctf-web/teams/GET_TEAM_GROUPS_FAILURE';
const SEARCH_TEAMS_REQUEST = 'saints-xctf-web/teams/SEARCH_TEAMS_REQUEST';
const SEARCH_TEAMS_SUCCESS = 'saints-xctf-web/teams/SEARCH_TEAMS_SUCCESS';
const SEARCH_TEAMS_FAILURE = 'saints-xctf-web/teams/SEARCH_TEAMS_FAILURE';

// Action Types

interface GetTeamGroupsRequestAction {
  type: typeof GET_TEAM_GROUPS_REQUEST;
  teamName: string;
}

interface GetTeamGroupsSuccessAction {
  type: typeof GET_TEAM_GROUPS_SUCCESS;
  groups: Group[];
  teamName: string;
}

interface GetTeamGroupsFailureAction {
  type: typeof GET_TEAM_GROUPS_FAILURE;
  serverError: string;
  teamName: string;
}

interface SearchTeamsRequestAction {
  type: typeof SEARCH_TEAMS_REQUEST;
  text: string;
}

interface SearchTeamsSuccessAction {
  type: typeof SEARCH_TEAMS_SUCCESS;
  teams: Team[];
  text: string;
}

interface SearchTeamsFailureAction {
  type: typeof SEARCH_TEAMS_FAILURE;
  serverError: string;
  text: string;
}

type TeamActionTypes =
  | GetTeamGroupsRequestAction
  | GetTeamGroupsSuccessAction
  | GetTeamGroupsFailureAction
  | SearchTeamsRequestAction
  | SearchTeamsSuccessAction
  | SearchTeamsFailureAction;

// Reducer
const initialState: TeamState = {
  team: {},
  search: {},
};

function getTeamGroupsRequestReducer(state: TeamState, action: GetTeamGroupsRequestAction): TeamState {
  const existingTeamState = state.team[action.teamName] ?? {};

  return {
    ...state,
    team: {
      ...state.team,
      [action.teamName]: {
        ...existingTeamState,
        groups: {
          isFetching: true,
          lastUpdated: moment().unix(),
        },
      },
    },
  };
}

function getTeamGroupsSuccessReducer(state: TeamState, action: GetTeamGroupsSuccessAction): TeamState {
  const existingTeamState = state.team[action.teamName] ?? {};

  return {
    ...state,
    team: {
      ...state.team,
      [action.teamName]: {
        ...existingTeamState,
        groups: {
          isFetching: false,
          lastUpdated: moment().unix(),
          items: action.groups,
        },
      },
    },
  };
}

function getTeamGroupsFailureReducer(state: TeamState, action: GetTeamGroupsFailureAction): TeamState {
  const existingTeamState = state.team[action.teamName] ?? {};

  return {
    ...state,
    team: {
      ...state.team,
      [action.teamName]: {
        ...existingTeamState,
        groups: {
          isFetching: false,
          lastUpdated: moment().unix(),
          serverError: action.serverError,
        },
      },
    },
  };
}

export function getSearchTeamsRequestReducer(state: TeamState, action: SearchTeamsRequestAction): TeamState {
  return {
    ...state,
    search: {
      ...state.search,
      [action.text]: {
        isFetching: true,
        lastUpdated: moment().unix(),
      },
    },
  };
}

export function getSearchTeamsSuccessReducer(state: TeamState, action: SearchTeamsSuccessAction): TeamState {
  return {
    ...state,
    search: {
      ...state.search,
      [action.text]: {
        isFetching: false,
        lastUpdated: moment().unix(),
        items: action.teams,
      },
    },
  };
}

export function getSearchTeamsFailureReducer(state: TeamState, action: SearchTeamsFailureAction): TeamState {
  return {
    ...state,
    search: {
      ...state.search,
      [action.text]: {
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: action.serverError,
      },
    },
  };
}

export default function reducer(state = initialState, action: TeamActionTypes): TeamState {
  switch (action.type) {
    case GET_TEAM_GROUPS_REQUEST:
      return getTeamGroupsRequestReducer(state, action);
    case GET_TEAM_GROUPS_SUCCESS:
      return getTeamGroupsSuccessReducer(state, action);
    case GET_TEAM_GROUPS_FAILURE:
      return getTeamGroupsFailureReducer(state, action);
    case SEARCH_TEAMS_REQUEST:
      return getSearchTeamsRequestReducer(state, action);
    case SEARCH_TEAMS_SUCCESS:
      return getSearchTeamsSuccessReducer(state, action);
    case SEARCH_TEAMS_FAILURE:
      return getSearchTeamsFailureReducer(state, action);
    default:
      return state;
  }
}

// Action Creators
export function getTeamGroupsRequest(teamName: string): GetTeamGroupsRequestAction {
  return {
    type: GET_TEAM_GROUPS_REQUEST,
    teamName,
  };
}

export function getTeamGroupsSuccess(groups: Group[], teamName: string): GetTeamGroupsSuccessAction {
  return {
    type: GET_TEAM_GROUPS_SUCCESS,
    groups,
    teamName,
  };
}

export function getTeamGroupsFailure(serverError: string, teamName: string): GetTeamGroupsFailureAction {
  return {
    type: GET_TEAM_GROUPS_FAILURE,
    serverError,
    teamName,
  };
}

export function searchTeamsRequest(text: string): SearchTeamsRequestAction {
  return {
    type: SEARCH_TEAMS_REQUEST,
    text,
  };
}

export function searchTeamsSuccess(teams: Team[], text: string): SearchTeamsSuccessAction {
  return {
    type: SEARCH_TEAMS_SUCCESS,
    teams,
    text,
  };
}

export function searchTeamsFailure(serverError: string, text: string): SearchTeamsFailureAction {
  return {
    type: SEARCH_TEAMS_FAILURE,
    serverError,
    text,
  };
}

export function getTeamGroups(teamName: string): AppThunk<Promise<void>, TeamState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getTeamGroupsRequest(teamName));

    try {
      const response = await api.get(`teams/groups/${teamName}`);
      const { team_groups } = response.data;

      dispatch(getTeamGroupsSuccess(team_groups, teamName));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getTeamGroupsFailure(serverError, teamName));
    }
  };
}

export function searchTeams(text: string): AppThunk<Promise<void>, TeamState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(searchTeamsRequest(text));

    try {
      const response = await api.get(`teams/search/${text}/6`);
      const { teams } = response.data;

      dispatch(searchTeamsSuccess(teams, text));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(searchTeamsFailure(serverError, text));
    }
  };
}
