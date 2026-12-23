/**
 * Tests for the logs Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import {
  addComment,
  addCommentToFeed,
  deleteLog,
  getLog,
  invalidateLogCreated,
  invalidateLogUpdated,
  logFeed,
  postComment,
  postLog,
  putLog
} from '../../src/redux/modules/logs';
import { answerWith, dispatch, getState, requests, setupApiStore, testRequests } from '../test-utils/apiStore';
import { march6thLog } from '../test-utils/logMocks';

const values = ['Run', 'NY', '2026-12-15', 'run', 5, 'miles', '00:40:00', 6, 'Easy'] as const;
const body = {
  name: 'Run',
  location: 'NY',
  date: '2026-12-15',
  type: 'run',
  distance: 5,
  metric: 'miles',
  time: '00:40:00',
  feel: 6,
  description: 'Easy'
};
const comment = {
  comment_id: 1,
  username: 'joe',
  first: 'Joe',
  last: 'Smith',
  log_id: 1,
  time: '2026-12-14 12:00:00',
  content: 'Nice'
};
const newComment = { username: 'andy', first: 'Andy', last: 'Jarombek', log_id: 1, content: 'Thanks' };

const create = (): unknown => postLog('andy', 'Andy', 'Jarombek', ...values);

describe('logs', () => {
  setupApiStore();

  testRequests([
    { name: 'getLog', start: () => getLog(1), select: (state) => state.logs.items[1] },
    {
      name: 'logFeed',
      start: () => logFeed('user', 'andy', 10, 0),
      select: (state) => state.logs.feeds['user-andy'].pages[1]
    },
    { name: 'postLog', start: create, select: (state) => state.logs.newLog },
    {
      name: 'putLog',
      start: (id) => putLog(id, ...values),
      select: (state, id) => state.logs.updateLogs[id],
      data: { updated: true }
    },
    {
      name: 'deleteLog',
      start: (id) => deleteLog(id),
      select: (state, id) => state.logs.deletedLogs[id],
      data: { deleted: true }
    },
    {
      name: 'postComment',
      start: (id) => postComment(id, 'andy', 'Andy', 'Jarombek', 'Nice'),
      select: (state, id) => state.logs.newComments[id],
      data: { added: true }
    }
  ]);

  it('gets a log and adds a comment to it', async () => {
    answerWith({ status: 200, data: { log: march6thLog, comments: [comment] } });
    await dispatch(getLog(1));
    expect(getState().logs.items[1]).toMatchObject({ ...march6thLog, comments: [comment] });

    dispatch(addComment(1, 'Thanks', 'andy', 'Andy', 'Jarombek'));
    expect(getState().logs.items[1].name).toBe(march6thLog.name);
    expect(getState().logs.items[1].comments).toEqual([expect.objectContaining(newComment), comment]);
  });

  it('keeps the pages of a feed', async () => {
    answerWith({ status: 200, data: { logs: [march6thLog], next: null, pages: 2 } });
    await dispatch(logFeed('user', 'andy', 10, 0));
    const firstPage = getState().logs.feeds['user-andy'].pages[1];
    expect(firstPage).toMatchObject({ items: [march6thLog], pages: 2, serverError: null });

    answerWith({ status: 500 });
    await dispatch(logFeed('user', 'andy', 10, 10));
    expect(requests.map(({ url }) => url)).toEqual(['log_feed/user/andy/10/0', 'log_feed/user/andy/10/10']);
    expect(getState().logs.feeds['user-andy'].pages[1]).toBe(firstPage);
    expect(getState().logs.feeds['user-andy'].pages[2].isFetching).toBe(false);
  });

  it('adds a comment to one log of a feed', async () => {
    const logs = [1, 2].map((id) => ({ ...march6thLog, log_id: id, comments: [comment] }));
    answerWith({ status: 200, data: { logs, next: null, pages: 1 } });
    await dispatch(logFeed('user', 'andy', 10, 0));
    dispatch(addCommentToFeed(1, 'Thanks', 'andy', 'Andy', 'Jarombek', 'user', 'andy', 1, 0));

    const { items, pages } = getState().logs.feeds['user-andy'].pages[1];
    expect(pages).toBe(1);
    expect(items[0].comments).toEqual([expect.objectContaining(newComment), comment]);
    expect(items[1].comments).toEqual([comment]);
  });

  it('creates a log', async () => {
    answerWith({ status: 201, data: { log: { log_id: 5 } } });
    expect(await dispatch(create())).toBe(5);

    expect(requests).toEqual([
      { method: 'post', url: 'logs/', data: { username: 'andy', first: 'Andy', last: 'Jarombek', ...body } }
    ]);
    expect(getState().logs.newLog).toMatchObject({ created: true, serverError: null });

    dispatch(invalidateLogCreated());
    expect(getState().logs.newLog).toMatchObject({ created: true, didInvalidate: true });

    answerWith({ status: 500 });
    expect(await dispatch(create())).toBeNull();
    expect(getState().logs.newLog.created).toBe(false);
  });

  it('updates a log', async () => {
    answerWith({ status: 200, data: { updated: true } });
    expect(await dispatch(putLog(1, ...values))).toBe(true);

    expect(requests).toEqual([{ method: 'put', url: 'logs/1', data: { log_id: 1, ...body } }]);
    expect(getState().logs.updateLogs[1]).toMatchObject({ updated: true, serverError: null });

    dispatch(invalidateLogUpdated(1));
    expect(getState().logs.updateLogs[1]).toMatchObject({ updated: true, didInvalidate: true });

    answerWith({ status: 500 });
    expect(await dispatch(putLog(1, ...values))).toBe(false);
    expect(getState().logs.updateLogs[1].updated).toBe(false);
  });

  it('deletes a log', async () => {
    answerWith({ status: 204 });
    await dispatch(deleteLog(1));
    expect(requests[0]).toMatchObject({ method: 'delete', url: 'logs/1' });
    expect(getState().logs.deletedLogs[1].deleted).toBe(true);

    answerWith({ status: 500 });
    await dispatch(deleteLog(1));
    expect(getState().logs.deletedLogs[1].deleted).toBe(false);
  });

  it('creates a comment', async () => {
    answerWith({ status: 201, data: { added: true } });
    expect(await dispatch(postComment(1, 'andy', 'Andy', 'Jarombek', 'Thanks'))).toBe(true);
    expect(requests[0]).toMatchObject({ method: 'post', url: 'comments/', data: newComment });
    expect(getState().logs.newComments[1].created).toBe(true);

    answerWith({ status: 500 });
    expect(await dispatch(postComment(1, 'andy', 'Andy', 'Jarombek', 'Thanks'))).toBe(false);
    expect(getState().logs.newComments[1].created).toBe(false);
  });
});
