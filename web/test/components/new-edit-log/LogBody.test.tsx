/**
 * Unit tests for the form that creates and edits exercise logs.
 * @author Andrew Jarombek
 * @since 12/29/2026
 */

import React from 'react';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import LogBody from '../../../src/components/new-edit-log/LogBody';
import EditLog from '../../../src/containers/EditLog/EditLog';
import { signIn } from '../../../src/redux/modules/auth';
import { getRangeView } from '../../../src/redux/modules/rangeView';
import { Log, LogType, Metric } from '../../../src/redux/types';
import { answerWith, dispatch, getState, requests, setupApiStore } from '../../test-utils/apiStore';
import { click, currentPath, renderPage } from '../../test-utils/formPages';
import { march6thLog } from '../../test-utils/logMocks';
import { andy } from '../../test-utils/userMocks';

const NAME_TIP = 'Exercise logs must have a name.';
const DATE_TIP = 'A date is required and may not be in the future.';
const DISTANCE_TIP = 'A distance is required if no time is entered.';
const TIME_TIP = 'A time is required if no distance is entered.';

const CREATED = 'Exercise log created!';
const CREATE_ERROR = /^An unexpected error occurred while creating an exercise log\./;
const UPDATE_ERROR = /^An unexpected error occurred while updating the exercise log\./;

const created = { status: 201, data: { added: true, log: { log_id: 1 } } };
const updated = { status: 200, data: { updated: true } };
const failed = { status: 500, data: { error: 'The database is down.' } };

// Two days before today, which is 2026-12-15 in the tests
const existingLog: Log = {
  ...march6thLog,
  name: 'Bike Path',
  date: '2026-12-13',
  type: LogType.BIKE,
  distance: 20.5,
  metric: Metric.KILOMETERS,
  time: '1:02:03',
  feel: 9,
  description: 'Windy'
};

type Field = 'name' | 'location' | 'date' | 'distance' | 'time' | 'description';
type Values = Partial<Record<Field, string>>;

const field = (name: Field): HTMLInputElement =>
  name === 'description' ? screen.getByPlaceholderText('...') : document.querySelector(`input[name="${name}"]`);

const enter = (values: Values): void => {
  Object.entries(values).forEach(([name, value]) => {
    fireEvent.change(field(name as Field), { target: { value } });
  });
};

const entered = (): Values => ({
  name: field('name').value,
  location: field('location').value,
  date: field('date').value,
  distance: field('distance').value,
  time: field('time').value,
  description: field('description').value
});

const choose = (select: 'exerciseTypeSelect' | 'exerciseMetricSelect', option: string): void => {
  fireEvent.click(document.querySelector(`.${select} > div`));
  fireEvent.click(screen.getByText(option));
};

// The slider is 1,000 pixels wide, so every feel has 100 pixels.
const chooseFeel = (feel: number): void => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1000);
  fireEvent.mouseDown(document.querySelector('.stepSlider'), { clientX: feel * 100 - 50 });
};

const tips = (): string[] =>
  [NAME_TIP, DATE_TIP, DISTANCE_TIP, TIME_TIP].filter((tip) => !screen.getByText(tip).hidden);

// Requests are sent a moment after the click, so a test that expects fewer has to wait for them.
const expectRequests = async (count: number): Promise<void> => {
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  expect(requests).toHaveLength(count);
};

const metricTypes = ['Miles', 'Kilometers', 'Meters'];

const renderNewLog = (): void => renderPage(<LogBody user={andy} />);
const renderExistingLog = (): void => renderPage(<LogBody user={andy} existingLog={existingLog} />);

describe('LogBody', () => {
  setupApiStore();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('for a new log', () => {
    beforeEach(() => {
      renderNewLog();
    });

    it('sends what was entered', async () => {
      answerWith(created);
      enter({
        name: '  Long Run ',
        location: ' Riverside, CT  ',
        date: '2026-12-14',
        distance: '16.126',
        time: '10203',
        description: ' With @joe \n'
      });
      choose('exerciseTypeSelect', 'Swim');
      choose('exerciseMetricSelect', 'Meters');
      chooseFeel(8);
      expect(screen.getByText('Good')).toBeTruthy();

      click('Create');
      expect(await screen.findByText(CREATED)).toBeTruthy();
      expect(requests).toEqual([
        {
          method: 'post',
          url: 'logs/',
          data: {
            username: 'andy',
            first: 'Andy',
            last: 'Jarombek',
            name: 'Long Run',
            location: 'Riverside, CT',
            date: '2026-12-14',
            type: 'swim',
            distance: 16.13,
            metric: 'meters',
            time: '01:02:03',
            feel: 8,
            description: 'With @joe'
          }
        }
      ]);
    });

    it('is a run in miles today with an average feel, unless something else is chosen', async () => {
      answerWith(created);
      expect(screen.getByText('Average')).toBeTruthy();
      enter({ name: 'Run', distance: '5' });
      click('Create');

      await screen.findByText(CREATED);
      expect(requests[0].data).toMatchObject({ date: '2026-12-15', type: 'run', metric: 'miles', feel: 6 });
    });

    it.each([
      [1, 'Terrible'],
      [10, 'Fantastic']
    ])('sends the feel %d for "%s"', async (feel, name) => {
      answerWith(created);
      enter({ name: 'Run', distance: '5' });
      chooseFeel(feel);
      expect(screen.getByText(name)).toBeTruthy();

      click('Create');
      await screen.findByText(CREATED);
      expect(requests[0].data).toMatchObject({ feel });
    });

    it.each([
      ['5', '5', '00:00:05'],
      ['45', '45', '00:00:45'],
      ['130', '1:30', '00:01:30'],
      ['2045', '20:45', '00:20:45'],
      ['12345', '1:23:45', '01:23:45'],
      ['102030', '10:20:30', '10:20:30'],
      ['a1b2:3 4!', '12:34', '00:12:34']
    ])('shows the time "%s" as %s, and sends it as %s', async (time, shown, sent) => {
      answerWith(created);
      enter({ name: 'Run', time });
      expect(field('time').value).toBe(shown);

      click('Create');
      await screen.findByText(CREATED);
      expect(requests[0].data).toMatchObject({ time: sent });
    });

    it('formats the time while it is typed and deleted, and refuses a seventh digit', () => {
      const type = (digit: string): string => {
        enter({ time: field('time').value + digit });
        return field('time').value;
      };

      expect([...'1234567'].map(type)).toEqual(['1', '12', '1:23', '12:34', '1:23:45', '12:34:56', '12:34:56']);

      enter({ time: '12:34:5' });
      expect(field('time').value).toBe('1:23:45');
    });

    it.each([
      ['a name', { name: '' }, [NAME_TIP]],
      ['a date', { date: '' }, [DATE_TIP]],
      ['a date that is not in the future', { date: '2026-12-16' }, [DATE_TIP]],
      ['a distance or a time', { distance: '' }, [DISTANCE_TIP, TIME_TIP]]
    ])('is only sent with %s', async (_required, invalid: Values, expectedTips) => {
      answerWith(created);
      const valid = { name: 'Run', date: '2026-12-15', distance: '5' };

      enter({ ...valid, ...invalid });
      click('Create');
      expect(tips()).toEqual(expectedTips);
      await expectRequests(0);

      enter(valid);
      expect(tips()).toEqual([]);
      click('Create');
      expect(await screen.findByText(CREATED)).toBeTruthy();
      expect(requests).toHaveLength(1);
    });

    it('shows everything that is missing at once', async () => {
      enter({ date: '' });
      click('Create');

      expect(tips()).toEqual([NAME_TIP, DATE_TIP, DISTANCE_TIP, TIME_TIP]);
      await expectRequests(0);
    });

    it('warns about what is missing before it is sent', () => {
      enter({ name: 'Run', distance: '5' });
      expect(tips()).toEqual([]);

      enter({ name: ' ' });
      expect(tips()).toEqual([NAME_TIP]);

      enter({ name: 'Run', date: '2026-12-16' });
      expect(tips()).toEqual([DATE_TIP]);

      enter({ date: '2026-12-15', distance: '' });
      expect(tips()).toEqual([DISTANCE_TIP, TIME_TIP]);

      enter({ time: '5' });
      expect(tips()).toEqual([]);

      enter({ time: '' });
      expect(tips()).toEqual([DISTANCE_TIP, TIME_TIP]);
    });

    it('does not warn about the distance when there is a time', () => {
      enter({ time: '3000', distance: '5' });
      enter({ distance: '' });
      expect(tips()).toEqual([]);
    });

    it('does not warn about the time when there is a distance', () => {
      enter({ distance: '5', time: '3000' });
      enter({ time: '' });
      expect(tips()).toEqual([]);
    });

    it.each([
      ['a blank name', { name: '  ' }],
      ['99 seconds', { distance: '', time: '99' }],
      ['60 minutes', { distance: '', time: '6000' }],
      ['a negative distance', { distance: '-5' }],
      ['a distance of zero and no time', { distance: '0' }]
    ])('is not sent with %s', async (_invalid, invalid: Values) => {
      enter({ name: 'Run', distance: '5' });
      enter(invalid);
      click('Create');
      await expectRequests(0);
    });

    it.each([
      ['-5', '', 'A distance may not be negative.'],
      ['', '99', 'Minutes and seconds must be less than 60.']
    ])('says what is wrong with the distance "%s" and the time "%s"', (distance, time, tip) => {
      enter({ name: 'Run', distance, time });
      click('Create');
      expect(screen.getByText(tip).hidden).toBe(false);
    });

    it('does not mark the time while it is typed', () => {
      enter({ name: 'Run', time: '362' });
      expect(tips()).toEqual([]);
    });

    it('sends an hour of 99 minutes', async () => {
      answerWith(created);
      enter({ name: 'Run', time: '995959' });
      click('Create');
      await screen.findByText(CREATED);
      expect(requests[0].data).toMatchObject({ time: '99:59:59' });
    });

    it('follows the mouse while the feel is dragged', () => {
      jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1000);
      fireEvent.mouseDown(document.querySelector('.stepSlider'), { clientX: 550 });

      ['Fairly Good', 'Good', 'Great', 'Fantastic', 'Average'].forEach((feel, index) => {
        fireEvent.mouseMove(window, { clientX: index < 4 ? 650 + index * 100 : 550 });
        expect(screen.getByText(feel)).toBeTruthy();
      });

      fireEvent.mouseUp(window);
      fireEvent.mouseMove(window, { clientX: 950 });
      expect(screen.getByText('Average')).toBeTruthy();
    });

    it('is empty after a save, and can create another log', async () => {
      answerWith(created);
      enter({ name: 'Run', location: 'Riverside, CT', distance: '5', time: '3000', description: 'Sunny' });
      chooseFeel(10);
      click('Create');

      await screen.findByText(CREATED);
      expect(entered()).toEqual({
        name: '',
        location: '',
        date: '2026-12-15',
        distance: '',
        time: '',
        description: ''
      });
      expect(screen.getByText('Average')).toBeTruthy();
      expect(tips()).toEqual([]);

      enter({ name: 'Cool Down' });
      click('Create');
      expect(tips()).toEqual([DISTANCE_TIP, TIME_TIP]);
      await expectRequests(1);

      enter({ time: '1000' });
      click('Create');
      await waitFor(() => expect(field('name').value).toBe(''));
      expect(requests[1].data).toMatchObject({ name: 'Cool Down', distance: 0, time: '00:10:00', feel: 6 });
    });

    it.each([
      ['the server fails', [failed]],
      ['there is no connection', []]
    ])('keeps what was entered when %s, and can try again', async (_reason, answers) => {
      const values = {
        name: 'Run',
        location: 'Riverside, CT',
        date: '2026-12-14',
        distance: '5',
        time: '30:00',
        description: 'Sunny'
      };
      answerWith(...answers);
      enter(values);
      chooseFeel(10);
      click('Create');

      expect(await screen.findByText(CREATE_ERROR)).toBeTruthy();
      expect(entered()).toEqual(values);
      expect(screen.getByText('Fantastic')).toBeTruthy();

      answerWith(created);
      click('Create');
      expect(await screen.findByText(CREATED)).toBeTruthy();
      expect(screen.queryByText(CREATE_ERROR)).toBeNull();
      expect(requests[1]).toEqual(requests[0]);
    });

    it.each([
      ['saved', created, CREATED],
      ['not saved', failed, CREATE_ERROR]
    ])('has no message about the last log, which was %s, when it is opened again', async (_result, answer, message) => {
      answerWith(answer);
      enter({ name: 'Run', distance: '5' });
      click('Create');
      await screen.findByText(message);

      cleanup();
      renderNewLog();
      expect(screen.queryByText(message)).toBeNull();
    });
  });

  describe('for an existing log', () => {
    // The API answers without the zero before the hours.
    const sentLog = {
      log_id: 1,
      name: 'Bike Path',
      location: 'New York, NY',
      date: '2026-12-13',
      type: 'bike',
      distance: 20.5,
      metric: 'kilometers',
      time: '01:02:03',
      feel: 9,
      description: 'Windy'
    };

    beforeEach(() => {
      renderExistingLog();
    });

    it('starts with the values of the log', () => {
      expect(entered()).toEqual({
        name: 'Bike Path',
        location: 'New York, NY',
        date: '2026-12-13',
        distance: '20.50',
        time: '1:02:03',
        description: 'Windy'
      });
      expect(screen.getByText('Bike')).toBeTruthy();
      expect(screen.getByText('Great')).toBeTruthy();
      expect(tips()).toEqual([]);
    });

    it('keeps the values that are not changed, and goes to the dashboard after a save', async () => {
      answerWith(updated);
      enter({ name: 'Bike Path Loop' });
      click('Submit Changes');
      expect(currentPath()).toBe('/start');

      await waitFor(() => expect(currentPath()).toBe('/dashboard'));
      expect(requests).toEqual([{ method: 'put', url: 'logs/1', data: { ...sentLog, name: 'Bike Path Loop' } }]);
    });

    it('sends the values that are changed', async () => {
      answerWith(updated);
      const changes = { name: 'Track', location: 'Boston, MA', date: '2026-12-14', description: 'Rainy' };
      enter({ ...changes, distance: '3.456', time: '5959' });
      choose('exerciseTypeSelect', 'Other');
      choose('exerciseMetricSelect', 'Meters');
      chooseFeel(2);
      click('Submit Changes');

      await waitFor(() => expect(currentPath()).toBe('/dashboard'));
      expect(requests[0].data).toEqual({
        log_id: 1,
        ...changes,
        type: 'other',
        distance: 3.46,
        metric: 'meters',
        time: '00:59:59',
        feel: 2
      });
    });

    it.each([
      ['distance', { distance: 0 }],
      ['time', { time: '00:00:00' }]
    ])('can be saved without its %s', async (missing, sent) => {
      answerWith(updated);
      enter({ [missing]: '' });
      click('Submit Changes');

      await waitFor(() => expect(currentPath()).toBe('/dashboard'));
      expect(requests[0].data).toEqual({ ...sentLog, ...sent });
    });

    it.each([
      ['a name', { name: '' }, [NAME_TIP]],
      ['a date', { date: '' }, [DATE_TIP]],
      ['a date that is not in the future', { date: '2026-12-16' }, [DATE_TIP]],
      ['a distance or a time', { distance: '', time: '' }, [DISTANCE_TIP, TIME_TIP]]
    ])('is only sent with %s', async (_required, invalid: Values, expectedTips) => {
      enter(invalid);
      click('Submit Changes');

      expect(tips()).toEqual(expectedTips);
      await expectRequests(0);
      expect(currentPath()).toBe('/start');
    });

    it('trims the values', async () => {
      answerWith(updated);
      enter({ name: '  Track ', location: ' Boston, MA ', description: ' Rainy\n' });
      click('Submit Changes');
      await waitFor(() => expect(currentPath()).toBe('/dashboard'));
      expect(requests[0].data).toMatchObject({ name: 'Track', location: 'Boston, MA', description: 'Rainy' });
    });

    it.each([
      ['the server fails', [failed]],
      ['there is no connection', []]
    ])('keeps the changes when %s, and can try again', async (_reason, answers) => {
      answerWith(...answers);
      enter({ name: 'Track', description: 'Rainy' });
      click('Submit Changes');

      expect(await screen.findByText(UPDATE_ERROR)).toBeTruthy();
      expect(entered()).toMatchObject({ name: 'Track', description: 'Rainy' });
      expect(currentPath()).toBe('/start');

      answerWith(updated);
      click('Submit Changes');
      await waitFor(() => expect(currentPath()).toBe('/dashboard'));
      expect(requests[1]).toEqual(requests[0]);
    });

    it('stays open when the log is edited again after a save', async () => {
      answerWith(updated);
      click('Submit Changes');
      await waitFor(() => expect(currentPath()).toBe('/dashboard'));

      cleanup();
      renderExistingLog();
      expect(currentPath()).toBe('/start');
    });

    it('has no message about the last failure when the log is edited again', async () => {
      answerWith(failed);
      click('Submit Changes');
      await screen.findByText(UPDATE_ERROR);

      cleanup();
      renderExistingLog();
      expect(screen.queryByText(UPDATE_ERROR)).toBeNull();
    });
  });

  describe('for an existing log without', () => {
    it('a distance, from the apps', async () => {
      answerWith(updated);
      renderPage(<LogBody user={andy} existingLog={{ ...existingLog, distance: null }} />);
      expect(entered()).toMatchObject({ name: 'Bike Path', distance: '', time: '1:02:03' });

      click('Submit Changes');
      await waitFor(() => expect(currentPath()).toBe('/dashboard'));
      expect(requests[0].data).toMatchObject({ distance: 0, time: '01:02:03' });
    });

    it('a time', async () => {
      answerWith(updated);
      renderPage(<LogBody user={andy} existingLog={{ ...existingLog, time: null }} />);
      expect(entered()).toMatchObject({ distance: '20.50', time: '' });

      click('Submit Changes');
      await waitFor(() => expect(currentPath()).toBe('/dashboard'));
      expect(requests[0].data).toMatchObject({ distance: 20.5, time: '00:00:00' });
    });

    it('a distance, from the website, is not saved once its time is removed', async () => {
      renderPage(<LogBody user={andy} existingLog={{ ...existingLog, distance: 0 }} />);
      expect(entered()).toMatchObject({ distance: '' });

      enter({ time: '' });
      click('Submit Changes');
      expect(tips()).toEqual([DISTANCE_TIP, TIME_TIP]);
      await expectRequests(0);
    });
  });

  it.each([
    [Metric.MILES, 'Miles'],
    [Metric.KILOMETERS, 'Kilometers'],
    [Metric.METERS, 'Meters']
  ])('shows the metric %s of an existing log', (metric, label) => {
    renderPage(<LogBody user={andy} existingLog={{ ...existingLog, metric }} />);
    metricTypes.filter((other) => other !== label).forEach((other) => expect(screen.queryByText(other)).toBeNull());
    expect(screen.getByText(label)).toBeTruthy();
  });

  it.each([
    ['a new log', renderNewLog, 'Create', created],
    ['an existing log', renderExistingLog, 'Submit Changes', updated]
  ])('is sent once when the button for %s is clicked twice', async (_log, renderForm, submit, answer) => {
    answerWith(answer);
    renderForm();
    enter({ name: 'Run', distance: '5' });
    click(submit);
    click(submit);
    await expectRequests(1);
  });

  it('has no form when the log cannot be loaded', async () => {
    answerWith(
      { status: 201, data: { signed_in: true, username: 'andy' } },
      { status: 200, data: { user: andy } }
    );
    await dispatch(signIn('andy', 'password'));

    answerWith({ status: 404, data: { error: 'the log does not exist' } });
    renderPage(
      <Routes>
        <Route path="/log/edit/:id" element={<EditLog />} />
      </Routes>,
      '/log/edit/7'
    );
    await waitFor(() => expect(getState().logs.items[7]?.serverError).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Submit Changes' })).toBeNull();
    expect(screen.getByText('Page Not Found')).toBeTruthy();
  });

  it.each([
    ['a new log', renderNewLog],
    ['an existing log', renderExistingLog]
  ])('goes to the dashboard without saving when %s is cancelled', async (_log, renderForm) => {
    renderForm();
    enter({ name: 'Run', distance: '5' });
    click('Cancel');

    expect(currentPath()).toBe('/dashboard');
    await expectRequests(0);
  });

  it.each([
    ['creating', renderNewLog, 'Create', created],
    ['editing', renderExistingLog, 'Submit Changes', updated]
  ])("forgets the user's old daily totals after %s a log", async (_action, renderForm, submit, answer) => {
    answerWith({ status: 200, data: { range_view: [{ date: '2026-12-15', miles: 5, feel: 6 }] } });
    await dispatch(getRangeView('users', 'andy', 'r', '2026-12-01', '2026-12-31'));
    expect(getState().rangeView.users.andy.r).toBeTruthy();

    answerWith(answer);
    renderForm();
    enter({ name: 'Run', distance: '5' });
    click(submit);
    await waitFor(() => expect(getState().rangeView.users.andy).toEqual({}));
  });
});
