/**
 * Tests for the notifications Redux module.
 * @author Andrew Jarombek
 * @since 12/27/2026
 */

import { getUserNotifications, putNotification, viewNotification } from '../../src/redux/modules/notifications';
import { Notification } from '../../src/redux/types';
import { answerWith, dispatch, getState, requests, setupApiStore, testRequests } from '../test-utils/apiStore';

const notification = (id: number): Notification => ({
  notification_id: id,
  username: 'andy',
  time: '2026-12-15 12:00:00',
  link: `/log/view/${id}`,
  viewed: 'N',
  description: 'Someone commented on your log.'
});

describe('notifications', () => {
  setupApiStore();

  testRequests([
    {
      name: 'getUserNotifications',
      start: () => getUserNotifications('andy'),
      select: (state) => state.notifications
    },
    {
      name: 'putNotification',
      start: (id) => putNotification(notification(id)),
      select: (state, id) => state.notifications.updateNotifications[id],
      data: { updated: true }
    }
  ]);

  it('gets the notifications of a user and marks one as viewed', async () => {
    answerWith({ status: 200, data: { notifications: [notification(1), notification(2)] } });
    await dispatch(getUserNotifications('andy'));

    expect(requests[0]).toMatchObject({ method: 'get', url: 'users/notifications/andy' });
    expect(getState().notifications.items).toEqual([notification(1), notification(2)]);

    dispatch(viewNotification(2));
    expect(getState().notifications.items).toEqual([notification(1), { ...notification(2), viewed: 'Y' }]);
  });

  it('updates a notification', async () => {
    answerWith({ status: 200, data: { updated: true } });
    expect(await dispatch(putNotification(notification(1)))).toBe(true);
    expect(requests).toEqual([{ method: 'put', url: 'notifications/1', data: notification(1) }]);
    expect(getState().notifications.updateNotifications[1].updated).toBe(true);

    answerWith({ status: 500 });
    expect(await dispatch(putNotification(notification(1)))).toBe(false);
    expect(getState().notifications.updateNotifications[1].updated).toBe(false);
  });
});
