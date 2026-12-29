/**
 * Exercise log redux module which follows the ducks pattern.
 * @author Andrew Jarombek
 * @since 7/25/2020
 */

import { api } from '../../datasources/apiRequest';
import type {
  Comment,
  DeletedLogs,
  Log,
  LogFeedPage,
  LogFeeds,
  Logs,
  LogsState,
  NewComments,
  NewLog,
  UpdateLogs,
} from '../types';
import type { Dispatch } from 'redux';
import moment from 'moment';
import type { AppThunk } from '../store';
import type { ApiError } from '../../datasources/apiRequest';
import { replaceEntry } from '../../utils/replaceEntry';

// Actions
const GET_LOG_REQUEST = 'saints-xctf-web/logs/GET_LOG_REQUEST';
const GET_LOG_SUCCESS = 'saints-xctf-web/logs/GET_LOG_SUCCESS';
const GET_LOG_FAILURE = 'saints-xctf-web/logs/GET_LOG_FAILURE';
const LOG_FEED_REQUEST = 'saints-xctf-web/logs/LOG_FEED_REQUEST';
const LOG_FEED_SUCCESS = 'saints-xctf-web/logs/LOG_FEED_SUCCESS';
const LOG_FEED_FAILURE = 'saints-xctf-web/logs/LOG_FEED_FAILURE';
const POST_LOG_REQUEST = 'saints-xctf-web/logs/POST_LOG_REQUEST';
const POST_LOG_SUCCESS = 'saints-xctf-web/logs/POST_LOG_SUCCESS';
const POST_LOG_FAILURE = 'saints-xctf-web/logs/POST_LOG_FAILURE';
const INVALIDATE_LOG_CREATED = 'saints-xctf-web/logs/INVALIDATE_LOG_CREATED';
const PUT_LOG_REQUEST = 'saints-xctf-web/logs/PUT_LOG_REQUEST';
const PUT_LOG_SUCCESS = 'saints-xctf-web/logs/PUT_LOG_SUCCESS';
const PUT_LOG_FAILURE = 'saints-xctf-web/logs/PUT_LOG_FAILURE';
const INVALIDATE_LOG_UPDATED = 'saints-xctf-web/logs/INVALIDATE_LOG_UPDATED';
const DELETE_LOG_REQUEST = 'saints-xctf-web/logs/DELETE_LOG_REQUEST';
const DELETE_LOG_SUCCESS = 'saints-xctf-web/logs/DELETE_LOG_SUCCESS';
const DELETE_LOG_FAILURE = 'saints-xctf-web/logs/DELETE_LOG_FAILURE';
const POST_COMMENT_REQUEST = 'saints-xctf-web/logs/POST_COMMENT_REQUEST';
const POST_COMMENT_SUCCESS = 'saints-xctf-web/logs/POST_COMMENT_SUCCESS';
const POST_COMMENT_FAILURE = 'saints-xctf-web/logs/POST_COMMENT_FAILURE';
const ADD_COMMENT_TO_FEED = 'saints-xctf-web/logs/ADD_COMMENT_TO_FEED';
const ADD_COMMENT = 'saints-xctf-web/logs/ADD_COMMENT';

// Action Types
interface GetLogRequestAction {
  type: typeof GET_LOG_REQUEST;
  id: number;
}

interface GetLogSuccessAction {
  type: typeof GET_LOG_SUCCESS;
  id: number;
  log: Log;
  comments: Comment[];
}

interface GetLogFailureAction {
  type: typeof GET_LOG_FAILURE;
  id: number;
  serverError: string;
}

interface LogFeedRequestAction {
  type: typeof LOG_FEED_REQUEST;
  filterBy: string;
  bucket: string;
  page: number;
}

interface LogFeedSuccessAction {
  type: typeof LOG_FEED_SUCCESS;
  filterBy: string;
  bucket: string;
  logs: Log[];
  next: string;
  page: number;
  pages: number;
}

interface LogFeedFailureAction {
  type: typeof LOG_FEED_FAILURE;
  filterBy: string;
  bucket: string;
  serverError: string;
  page: number;
}

interface PostLogRequestAction {
  type: typeof POST_LOG_REQUEST;
}

interface PostLogSuccessAction {
  type: typeof POST_LOG_SUCCESS;
}

interface PostLogFailureAction {
  type: typeof POST_LOG_FAILURE;
  serverError: string;
}

interface InvalidateLogCreatedAction {
  type: typeof INVALIDATE_LOG_CREATED;
}

interface PutLogRequestAction {
  type: typeof PUT_LOG_REQUEST;
  id: number;
}

interface PutLogSuccessAction {
  type: typeof PUT_LOG_SUCCESS;
  id: number;
}

interface PutLogFailureAction {
  type: typeof PUT_LOG_FAILURE;
  id: number;
  serverError: string;
}

interface InvalidateLogUpdatedAction {
  type: typeof INVALIDATE_LOG_UPDATED;
  id: number;
}

interface DeleteLogRequestAction {
  type: typeof DELETE_LOG_REQUEST;
  id: number;
}

interface DeleteLogSuccessAction {
  type: typeof DELETE_LOG_SUCCESS;
  id: number;
}

interface DeleteLogFailureAction {
  type: typeof DELETE_LOG_FAILURE;
  id: number;
  serverError: string;
}

/* I hope you are doing okay */
interface PostCommentRequestAction {
  type: typeof POST_COMMENT_REQUEST;
  logId: number;
}

interface PostCommentSuccessAction {
  type: typeof POST_COMMENT_SUCCESS;
  logId: number;
}

interface PostCommentFailureAction {
  type: typeof POST_COMMENT_FAILURE;
  logId: number;
  serverError: string;
}

interface AddCommentAction {
  type: typeof ADD_COMMENT;
  logId: number;
  content: string;
  username: string;
  first: string;
  last: string;
}

interface AddCommentToFeedAction {
  type: typeof ADD_COMMENT_TO_FEED;
  logId: number;
  content: string;
  username: string;
  first: string;
  last: string;
  filterBy: string;
  bucket: string;
  page: number;
  index: number;
}

type LogsActionTypes =
  | GetLogRequestAction
  | GetLogSuccessAction
  | GetLogFailureAction
  | LogFeedRequestAction
  | LogFeedSuccessAction
  | LogFeedFailureAction
  | PostLogRequestAction
  | PostLogSuccessAction
  | PostLogFailureAction
  | InvalidateLogCreatedAction
  | PutLogRequestAction
  | PutLogSuccessAction
  | PutLogFailureAction
  | InvalidateLogUpdatedAction
  | DeleteLogRequestAction
  | DeleteLogSuccessAction
  | DeleteLogFailureAction
  | PostCommentRequestAction
  | PostCommentSuccessAction
  | PostCommentFailureAction
  | AddCommentAction
  | AddCommentToFeedAction;

// Reducer
const initialState: LogsState = {
  isFetching: false,
  didInvalidate: false,
  lastUpdated: -1,
  items: {} as Logs,
  feeds: {} as LogFeeds,
  newLog: {} as NewLog,
  updateLogs: {} as UpdateLogs,
  deletedLogs: {} as DeletedLogs,
  newComments: {} as NewComments,
};

/**
 * Update the page of the log feed that an action is about, and keep the feed's other pages. Other feeds are dropped.
 * @param state The state before the action.
 * @param action An action with the filter, bucket and page of a log feed.
 * @param update Creates the new page from the previous one, which is undefined the first time.
 * @return The state after the action.
 */
function updateFeedPage(
  state: LogsState,
  action: LogFeedRequestAction | LogFeedSuccessAction | LogFeedFailureAction | AddCommentToFeedAction,
  update: (previous?: LogFeedPage) => LogFeedPage,
): LogsState {
  const feedName = `${action.filterBy}-${action.bucket}`;
  const pages = state.feeds[feedName]?.pages;

  return {
    ...state,
    feeds: {
      [feedName]: {
        filterBy: action.filterBy,
        bucket: action.bucket,
        pages: {
          ...pages,
          [action.page]: update(pages?.[action.page]),
        },
      },
    },
  };
}

function addCommentToFeedReducer(state: LogsState, action: AddCommentToFeedAction): LogsState {
  return updateFeedPage(state, action, (previous) => {
    const newItems = [...previous.items];
    newItems[action.index].comments = [
      {
        comment_id: -1,
        username: action.username,
        first: action.first,
        last: action.last,
        log_id: action.logId,
        time: moment().format('YYYY-MM-DD HH:mm:ss'),
        content: action.content,
      },
      ...newItems[action.index].comments,
    ];

    return {
      ...previous,
      isFetching: false,
      lastUpdated: moment().unix(),
      items: newItems,
    };
  });
}

function addCommentReducer(state: LogsState, action: AddCommentAction): LogsState {
  const newComments = [
    {
      comment_id: -1,
      username: action.username,
      first: action.first,
      last: action.last,
      log_id: action.logId,
      time: moment().format('YYYY-MM-DD HH:mm:ss'),
      content: action.content,
    },
    ...(state.items[action.logId].comments ?? []),
  ];

  return {
    ...state,
    items: {
      [action.logId]: {
        ...state.items[action.logId],
        comments: newComments,
      },
    },
  };
}

// Action Creators
export function getLogRequest(id: number): GetLogRequestAction {
  return {
    type: GET_LOG_REQUEST,
    id,
  };
}

export function getLogSuccess(id: number, log: Log, comments: Comment[]): GetLogSuccessAction {
  return {
    type: GET_LOG_SUCCESS,
    id,
    log,
    comments,
  };
}

export function getLogFailure(id: number, serverError: string): GetLogFailureAction {
  return {
    type: GET_LOG_FAILURE,
    id,
    serverError,
  };
}

export function logFeedRequest(page: number, filterBy: string, bucket: string): LogFeedRequestAction {
  return {
    type: LOG_FEED_REQUEST,
    filterBy,
    bucket,
    page,
  };
}

export function logFeedSuccess(
  page: number,
  filterBy: string,
  bucket: string,
  logs: Log[],
  next: string,
  pages: number,
): LogFeedSuccessAction {
  return {
    type: LOG_FEED_SUCCESS,
    filterBy,
    bucket,
    logs,
    next,
    page,
    pages,
  };
}

export function logFeedFailure(
  page: number,
  filterBy: string,
  bucket: string,
  serverError: string,
): LogFeedFailureAction {
  return {
    type: LOG_FEED_FAILURE,
    filterBy,
    bucket,
    serverError,
    page,
  };
}

export default function reducer(state: LogsState = initialState, action: LogsActionTypes): LogsState {
  switch (action.type) {
    case LOG_FEED_REQUEST:
      return updateFeedPage(state, action, (previous) => ({
        ...previous,
        isFetching: true,
        lastUpdated: moment().unix(),
      }));
    case LOG_FEED_SUCCESS:
      return updateFeedPage(state, action, (previous) => ({
        ...previous,
        isFetching: false,
        lastUpdated: moment().unix(),
        items: action.logs,
        pages: action.pages,
        serverError: null,
      }));
    case LOG_FEED_FAILURE:
      return updateFeedPage(state, action, (previous) => ({
        ...previous,
        isFetching: false,
        lastUpdated: moment().unix(),
        serverError: action.serverError,
      }));
    case GET_LOG_REQUEST:
      return {
        ...state,
        items: {
          [action.id]: {
            isFetching: true,
            lastUpdated: moment().unix(),
          },
        },
      };
    case GET_LOG_SUCCESS:
      return {
        ...state,
        items: {
          [action.id]: {
            isFetching: false,
            lastUpdated: moment().unix(),
            ...action.log,
            comments: action.comments,
          },
        },
      };
    case GET_LOG_FAILURE:
      return {
        ...state,
        items: {
          [action.id]: {
            isFetching: false,
            lastUpdated: moment().unix(),
            serverError: action.serverError,
          },
        },
      };
    case POST_LOG_REQUEST:
      return {
        ...state,
        newLog: {
          isFetching: true,
          lastUpdated: moment().unix(),
        },
      };
    case POST_LOG_SUCCESS:
      return {
        ...state,
        newLog: {
          isFetching: false,
          lastUpdated: moment().unix(),
          created: true,
          serverError: null,
        },
      };
    case POST_LOG_FAILURE:
      return {
        ...state,
        newLog: {
          isFetching: false,
          lastUpdated: moment().unix(),
          created: false,
          serverError: action.serverError,
        },
      };
    case INVALIDATE_LOG_CREATED:
      return {
        ...state,
        newLog: {
          ...state.newLog,
          didInvalidate: true,
        },
      };
    case PUT_LOG_REQUEST:
      return replaceEntry(state, 'updateLogs', action.id, {
        isFetching: true,
        lastUpdated: moment().unix(),
      });
    case PUT_LOG_SUCCESS:
      return replaceEntry(state, 'updateLogs', action.id, {
        isFetching: false,
        lastUpdated: moment().unix(),
        updated: true,
        serverError: null,
      });
    case PUT_LOG_FAILURE:
      return replaceEntry(state, 'updateLogs', action.id, {
        isFetching: false,
        lastUpdated: moment().unix(),
        updated: false,
        serverError: action.serverError,
      });
    case INVALIDATE_LOG_UPDATED:
      return replaceEntry(state, 'updateLogs', action.id, {
        ...state.updateLogs[action.id],
        didInvalidate: true,
      });
    case DELETE_LOG_REQUEST:
      return replaceEntry(state, 'deletedLogs', action.id, {
        isFetching: true,
        lastUpdated: moment().unix(),
      });
    case DELETE_LOG_SUCCESS:
      return replaceEntry(state, 'deletedLogs', action.id, {
        isFetching: false,
        lastUpdated: moment().unix(),
        deleted: true,
        serverError: null,
      });
    case DELETE_LOG_FAILURE:
      return replaceEntry(state, 'deletedLogs', action.id, {
        isFetching: false,
        lastUpdated: moment().unix(),
        deleted: false,
        serverError: action.serverError,
      });
    case POST_COMMENT_REQUEST:
      return replaceEntry(state, 'newComments', action.logId, {
        isFetching: true,
        lastUpdated: moment().unix(),
      });
    case POST_COMMENT_SUCCESS:
      return replaceEntry(state, 'newComments', action.logId, {
        isFetching: false,
        lastUpdated: moment().unix(),
        created: true,
        serverError: null,
      });
    case POST_COMMENT_FAILURE:
      return replaceEntry(state, 'newComments', action.logId, {
        isFetching: false,
        lastUpdated: moment().unix(),
        created: false,
        serverError: action.serverError,
      });
    case ADD_COMMENT_TO_FEED:
      return addCommentToFeedReducer(state, action);
    case ADD_COMMENT:
      return addCommentReducer(state, action);
    default:
      return state;
  }
}

export function postLogRequest(): PostLogRequestAction {
  return {
    type: POST_LOG_REQUEST,
  };
}

export function postLogSuccess(): PostLogSuccessAction {
  return {
    type: POST_LOG_SUCCESS,
  };
}

export function postLogFailure(serverError: string): PostLogFailureAction {
  return {
    type: POST_LOG_FAILURE,
    serverError,
  };
}

export function invalidateLogCreated(): InvalidateLogCreatedAction {
  return {
    type: INVALIDATE_LOG_CREATED,
  };
}

export function putLogRequest(id: number): PutLogRequestAction {
  return {
    type: PUT_LOG_REQUEST,
    id,
  };
}

export function putLogSuccess(id: number): PutLogSuccessAction {
  return {
    type: PUT_LOG_SUCCESS,
    id,
  };
}

export function putLogFailure(id: number, serverError: string): PutLogFailureAction {
  return {
    type: PUT_LOG_FAILURE,
    id,
    serverError,
  };
}

export function invalidateLogUpdated(id: number): InvalidateLogUpdatedAction {
  return {
    type: INVALIDATE_LOG_UPDATED,
    id,
  };
}

export function deleteLogRequest(id: number): DeleteLogRequestAction {
  return {
    type: DELETE_LOG_REQUEST,
    id,
  };
}

export function deleteLogSuccess(id: number): DeleteLogSuccessAction {
  return {
    type: DELETE_LOG_SUCCESS,
    id,
  };
}

export function deleteLogFailure(id: number, serverError: string): DeleteLogFailureAction {
  return {
    type: DELETE_LOG_FAILURE,
    id,
    serverError,
  };
}

export function postCommentRequest(logId: number): PostCommentRequestAction {
  return {
    type: POST_COMMENT_REQUEST,
    logId,
  };
}

export function postCommentSuccess(logId: number): PostCommentSuccessAction {
  return {
    type: POST_COMMENT_SUCCESS,
    logId,
  };
}

export function postCommentFailure(logId: number, serverError: string): PostCommentFailureAction {
  return {
    type: POST_COMMENT_FAILURE,
    logId,
    serverError,
  };
}

export function addCommentToFeed(
  logId: number,
  content: string,
  username: string,
  first: string,
  last: string,
  filterBy: string,
  bucket: string,
  page: number,
  index: number,
): AddCommentToFeedAction {
  return {
    type: ADD_COMMENT_TO_FEED,
    logId,
    content,
    username,
    first,
    last,
    filterBy,
    bucket,
    page,
    index,
  };
}

export function addComment(
  logId: number,
  content: string,
  username: string,
  first: string,
  last: string,
): AddCommentAction {
  return {
    type: ADD_COMMENT,
    logId,
    content,
    username,
    first,
    last,
  };
}

export function getLog(id: number): AppThunk<Promise<void>, LogsState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(getLogRequest(id));

    try {
      const response = await api.get(`logs/${id}`);
      const { log, comments } = response.data;

      dispatch(getLogSuccess(id, log, comments));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(getLogFailure(id, serverError));
    }
  };
}

export function logFeed(
  filterBy: string,
  bucket: string,
  limit: number,
  offset: number,
): AppThunk<Promise<void>, LogsState> {
  return async function (dispatch: Dispatch): Promise<void> {
    const page = offset / limit + 1;
    dispatch(logFeedRequest(page, filterBy, bucket));

    try {
      const response = await api.get(`log_feed/${filterBy}/${bucket}/${limit}/${offset}`);
      const { logs, next, pages } = response.data;

      dispatch(logFeedSuccess(page, filterBy, bucket, logs, next, pages));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(logFeedFailure(page, filterBy, bucket, serverError));
    }
  };
}

export function postLog(
  username: string,
  first: string,
  last: string,
  name: string,
  location: string,
  date: string,
  type: string,
  distance: number,
  metric: string,
  time: string,
  feel: number,
  description: string,
): AppThunk<Promise<number>, LogsState> {
  return async function (dispatch: Dispatch): Promise<number> {
    dispatch(postLogRequest());

    try {
      const response = await api.post('logs/', {
        username,
        first,
        last,
        name,
        location,
        date,
        type,
        distance,
        metric,
        time,
        feel,
        description,
      });

      dispatch(postLogSuccess());

      const { log_id: logId } = response.data.log;
      return logId;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(postLogFailure(serverError));

      return null;
    }
  };
}

export function putLog(
  id: number,
  name: string,
  location: string,
  date: string,
  type: string,
  distance: number,
  metric: string,
  time: string,
  feel: number,
  description: string,
): AppThunk<Promise<boolean>, LogsState> {
  return async function (dispatch: Dispatch): Promise<boolean> {
    dispatch(putLogRequest(id));

    try {
      const response = await api.put(`logs/${id}`, {
        log_id: id,
        name,
        location,
        date,
        type,
        distance,
        metric,
        time,
        feel,
        description,
      });

      dispatch(putLogSuccess(id));
      const { updated } = response.data;
      return updated;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(putLogFailure(id, serverError));

      return false;
    }
  };
}

export function deleteLog(id: number): AppThunk<Promise<void>, LogsState> {
  return async function (dispatch: Dispatch): Promise<void> {
    dispatch(deleteLogRequest(id));

    try {
      await api.delete(`logs/${id}`);

      dispatch(deleteLogSuccess(id));
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(deleteLogFailure(id, serverError));
    }
  };
}

export function postComment(
  logId: number,
  username: string,
  first: string,
  last: string,
  content: string,
): AppThunk<Promise<boolean>, LogsState> {
  return async function (dispatch: Dispatch): Promise<boolean> {
    dispatch(postCommentRequest(logId));

    try {
      const response = await api.post('comments/', {
        username,
        first,
        last,
        log_id: logId,
        content,
        time: moment().format('YYYY-MM-DD HH:mm:ss'),
      });

      dispatch(postCommentSuccess(logId));
      const { added } = response.data;
      return added;
    } catch (error) {
      const { response } = error as ApiError;
      const serverError = response?.data?.error ?? 'An unexpected error occurred.';

      dispatch(postCommentFailure(logId, serverError));

      return false;
    }
  };
}
