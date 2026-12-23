/**
 * Tests for the range view Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import moment from 'moment';
import { getRangeView, removeUserRangeView } from '../../src/redux/modules/rangeView';
import {
  answerWith,
  dispatch,
  getState,
  requests,
  setupApiStore,
  testRequests,
  UNEXPECTED_ERROR
} from '../test-utils/apiStore';

const items = [{ date: '2026-12-01', miles: 5, feel: 6 }];
const otherItems = [{ date: '2026-12-02', miles: 3, feel: 7 }];

const get = (filterBy = 'users', bucket = 'andy', exerciseTypes = 'r', start = '2026-12-01', end = '2026-12-31') =>
  getRangeView(filterBy, bucket, exerciseTypes, start, end);

const december = () => getState().rangeView.users.andy.r['2026-12-01:2026-12-31'];

describe('rangeView', () => {
  setupApiStore();

  testRequests([
    {
      name: 'getRangeView',
      start: (id) => get('users', `user${id}`),
      select: (state, id) => state.rangeView.users[`user${id}`].r['2026-12-01:2026-12-31'],
      data: { range_view: items }
    }
  ]);

  it('gets the exercise totals of a date range', async () => {
    answerWith({ status: 200, data: { range_view: items } });
    const before = moment().unix();

    expect(await dispatch(get())).toBe(true);
    expect(requests).toEqual([{ method: 'get', url: 'range_view/users/andy/r/2026-12-01/2026-12-31' }]);
    expect(december()).toEqual({ isFetching: false, lastUpdated: expect.any(Number), items, serverError: null });
    expect(december().lastUpdated).toBeGreaterThanOrEqual(before);
  });

  it('keeps the old items while it loads new ones', async () => {
    answerWith({ status: 200, data: { range_view: items } }, { status: 200, data: { range_view: otherItems } });
    await dispatch(get());

    const request = dispatch(get());
    expect(december()).toEqual({ isFetching: true, lastUpdated: expect.any(Number), items, serverError: null });

    await request;
    expect(december().items).toEqual(otherItems);
  });

  it('removes the old items when it fails, and the error when it succeeds', async () => {
    answerWith({ status: 200, data: { range_view: items } }, { status: 500 }, { status: 200, data: { range_view: items } });
    await dispatch(get());

    expect(await dispatch(get())).toBe(false);
    expect(december()).toEqual({
      isFetching: false,
      lastUpdated: expect.any(Number),
      items: null,
      serverError: UNEXPECTED_ERROR
    });

    await dispatch(get());
    expect(december()).toEqual({ isFetching: false, lastUpdated: expect.any(Number), items, serverError: null });
  });

  it('is empty without exercise types, and sends no request', async () => {
    expect(await dispatch(get('users', 'andy', ''))).toBe(true);

    expect(requests).toEqual([]);
    expect(getState().rangeView.users.andy['']['2026-12-01:2026-12-31']).toMatchObject({ isFetching: false, items: [] });
  });

  it.each([
    ['filter', ['groups', 'andy', 'r', '2026-12-01', '2026-12-31']],
    ['user', ['users', 'joe', 'r', '2026-12-01', '2026-12-31']],
    ['exercise type', ['users', 'andy', 'rb', '2026-12-01', '2026-12-31']],
    ['date range', ['users', 'andy', 'r', '2026-11-01', '2026-11-30']]
  ])('keeps the totals of another %s', async (_name, [filterBy, bucket, exerciseTypes, start, end]) => {
    const other = () => getState().rangeView[filterBy][bucket][exerciseTypes][`${start}:${end}`];

    answerWith({ status: 200, data: { range_view: items } }, { status: 200, data: { range_view: otherItems } });
    await dispatch(get());
    const first = december();
    await dispatch(get(filterBy, bucket, exerciseTypes, start, end));

    expect(december()).toBe(first);
    expect(other().items).toEqual(otherItems);

    answerWith({ status: 500 });
    await dispatch(get(filterBy, bucket, exerciseTypes, start, end));
    expect(december()).toBe(first);
    expect(other().items).toBeNull();
  });

  it('removes the totals of one user', async () => {
    answerWith({ status: 200, data: { range_view: items } });
    await dispatch(get());
    await dispatch(get('users', 'joe'));
    await dispatch(get('groups', 'andy'));
    const { users, groups } = getState().rangeView;

    dispatch(removeUserRangeView('andy'));

    expect(getState().rangeView.users.andy).toEqual({});
    expect(getState().rangeView.users.joe).toBe(users.joe);
    expect(getState().rangeView.groups).toBe(groups);
  });
});
