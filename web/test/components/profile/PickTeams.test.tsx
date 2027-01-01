/**
 * Unit tests for joining and leaving teams on the profile page, and for saving the changes.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import { act, fireEvent, screen } from '@testing-library/react';
import { answerWith, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click } from '../../test-utils/formPages';
import {
  addFoundTeam,
  changeGroup,
  changeTeam,
  clickTeam,
  earlyBirds,
  enterSearch,
  failed,
  foundTeams,
  hillClimbersGroups,
  loadMore,
  nightOwls,
  nothing,
  question,
  RELOAD_ERROR,
  renderMemberships,
  riverRunnersGroups,
  save,
  SAVE,
  SAVE_ERROR,
  SAVED,
  saved,
  search,
  shownMemberships,
  shownTeams
} from './membershipsPage';

// Requests are sent a moment after the change, so a test that expects none has to wait for them.
const expectNoRequests = async (): Promise<void> => {
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  expect(requests).toEqual([]);
};

describe('PickTeams', () => {
  setupApiStore();

  beforeEach(() => {
    renderMemberships();
  });

  describe('joining a team', () => {
    beforeEach(async () => {
      await search('o', [nightOwls, earlyBirds]);
      addFoundTeam('Night Owls');
    });

    it('asks first, and sends the request to join when it is saved', async () => {
      clickTeam('Night Owls');
      expect(question()).toBe('Are you sure you want to request to join the team Night Owls?');
      expect(button(SAVE).disabled).toBe(true);

      click('JOIN');
      expect(question()).toBeNull();
      expect(shownTeams()).toEqual({ ...shownMemberships, 'Night Owls': ['Pending'] });

      expect(await save()).toEqual({ ...nothing, teams_joined: ['night_owls'] });
      expect(screen.getByText(SAVED)).toBeTruthy();
    });

    it('changes nothing when the question is cancelled', () => {
      clickTeam('Night Owls');
      click('CANCEL');

      expect(question()).toBeNull();
      expect(shownTeams()).toEqual({ ...shownMemberships, 'Night Owls': ['Non-Member'] });
      expect(button(SAVE).disabled).toBe(true);
    });

    it('can be undone before it is saved', async () => {
      addFoundTeam('Early Birds');
      changeTeam('Night Owls', 'JOIN');
      changeTeam('Early Birds', 'JOIN');
      clickTeam('Night Owls');

      expect(question()).toBeNull();
      expect(shownTeams()).toEqual({ ...shownMemberships, 'Night Owls': ['Non-Member'], 'Early Birds': ['Pending'] });
      expect(await save()).toEqual({ ...nothing, teams_joined: ['early_birds'] });
    });

    it('is only sent once', async () => {
      addFoundTeam('Early Birds');
      changeTeam('Night Owls', 'JOIN');
      expect(await save()).toEqual({ ...nothing, teams_joined: ['night_owls'] });

      changeTeam('Early Birds', 'JOIN');
      expect(await save()).toEqual({ ...nothing, teams_joined: ['early_birds'] });
    });
  });

  describe('leaving a team', () => {
    it('asks first, and also leaves its group', async () => {
      clickTeam('River Runners');
      expect(question()).toBe(
        'Are you sure you want to leave the team River Runners? ' +
          'You will also be removed from the following groups: Road Racers'
      );
      expect(button(SAVE).disabled).toBe(true);

      click('LEAVE');
      expect(question()).toBeNull();
      expect(shownTeams()).toEqual({ ...shownMemberships, 'River Runners': ['Non-Member'] });

      expect(await save()).toEqual({
        ...nothing,
        teams_left: ['river_runners'],
        groups_left: [{ team_name: 'river_runners', group_name: 'road' }]
      });
      expect(screen.getByText(SAVED)).toBeTruthy();
    });

    it('withdraws a request to join a team, and does not mention groups without any', async () => {
      clickTeam('Hill Climbers');
      expect(question()).toBe('Are you sure you want to leave the team Hill Climbers?');

      click('LEAVE');
      expect(shownTeams()).toEqual({ ...shownMemberships, 'Hill Climbers': ['Non-Member'] });
      expect(await save()).toEqual({ ...nothing, teams_left: ['hill_climbers'] });
    });

    it('drops a request to join one of its groups, and keeps those of other teams', async () => {
      await loadMore('River Runners', riverRunnersGroups);
      await loadMore('Hill Climbers', hillClimbersGroups);
      changeGroup('River Runners', 'Track Team', 'JOIN');
      changeGroup('Hill Climbers', 'Trail Crew', 'JOIN');

      clickTeam('River Runners');
      expect(question()).toMatch(/groups: Road Racers, Track Team$/);
      click('LEAVE');

      expect(await save()).toEqual({
        teams_joined: [],
        teams_left: ['river_runners'],
        groups_joined: [{ team_name: 'hill_climbers', group_name: 'trail' }],
        groups_left: [{ team_name: 'river_runners', group_name: 'road' }]
      });
    });

    it('changes nothing when the question is cancelled', () => {
      clickTeam('River Runners');
      click('CANCEL');

      expect(question()).toBeNull();
      expect(shownTeams()).toEqual(shownMemberships);
      expect(button(SAVE).disabled).toBe(true);
    });

    it('can be undone before it is saved', async () => {
      changeTeam('River Runners', 'LEAVE');
      changeTeam('Hill Climbers', 'LEAVE');
      clickTeam('Hill Climbers');

      expect(question()).toBeNull();
      expect(shownTeams()).toEqual({ ...shownMemberships, 'River Runners': ['Non-Member'] });
      expect(await save()).toMatchObject({ teams_left: ['river_runners'] });
    });
  });

  it('sends all changes in one request', async () => {
    await search('o', [nightOwls, earlyBirds]);
    addFoundTeam('Night Owls');
    addFoundTeam('Early Birds');
    changeTeam('Night Owls', 'JOIN');
    changeTeam('Early Birds', 'JOIN');
    changeTeam('River Runners', 'LEAVE');
    changeTeam('Hill Climbers', 'LEAVE');

    expect(await save()).toEqual({
      teams_joined: ['night_owls', 'early_birds'],
      teams_left: ['river_runners', 'hill_climbers'],
      groups_joined: [],
      groups_left: [{ team_name: 'river_runners', group_name: 'road' }]
    });
  });

  it('cancels all changes', async () => {
    await search('o', [nightOwls]);
    addFoundTeam('Night Owls');
    await loadMore('Hill Climbers', hillClimbersGroups);
    changeTeam('Night Owls', 'JOIN');
    changeTeam('River Runners', 'LEAVE');
    changeGroup('Hill Climbers', 'Trail Crew', 'JOIN');
    expect(button(SAVE).disabled).toBe(false);

    click('Cancel');
    expect(shownTeams()).toEqual({
      'River Runners': ['Member - User', 'Road Racers: Accepted'],
      'Hill Climbers': ['Pending', 'Trail Crew: NonMember'],
      'Night Owls': ['Non-Member']
    });
    expect(button(SAVE).disabled).toBe(true);

    // None of them are sent with a later change.
    changeTeam('Hill Climbers', 'LEAVE');
    expect(await save()).toEqual({ ...nothing, teams_left: ['hill_climbers'] });
  });

  describe('searching for teams', () => {
    it('finds teams that are not shown yet', async () => {
      const riverRunners = { name: 'river_runners', title: 'River Runners' };
      const hillClimbers = { name: 'hill_climbers', title: 'Hill Climbers' };

      expect(await search('r', [riverRunners, nightOwls, hillClimbers, earlyBirds], 'Night Owls')).toEqual([
        'Night Owls',
        'Early Birds'
      ]);
      expect(requests).toEqual([{ method: 'get', url: 'teams/search/r/6', data: undefined }]);
    });

    it('adds a team that can be joined, and does not offer it again', async () => {
      await search('o', [nightOwls, earlyBirds]);
      addFoundTeam('Night Owls');

      expect(foundTeams()).toEqual(['Early Birds']);
      expect(shownTeams()).toEqual({ ...shownMemberships, 'Night Owls': ['Non-Member'] });
      expect(await search('i', [nightOwls, earlyBirds], 'Early Birds')).toEqual(['Early Birds']);
    });

    it('shows nothing and sends no request without a text', async () => {
      await search('o', [nightOwls]);
      requests.length = 0;

      enterSearch('');
      expect(foundTeams()).toEqual([]);
      await expectNoRequests();
    });

    it('does not send a search again that found teams', async () => {
      await search('o', [nightOwls]);
      enterSearch('');
      requests.length = 0;

      enterSearch('o');
      expect(foundTeams()).toEqual(['Night Owls']);
      await expectNoRequests();
    });

    it('can be repeated after it failed', async () => {
      answerWith({ status: 500 });
      enterSearch('o');
      await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
      expect(requests).toHaveLength(1);
      expect(foundTeams()).toEqual([]);

      enterSearch('');
      expect(await search('o', [nightOwls])).toEqual(['Night Owls']);
    });
  });

  describe('saving', () => {
    it('is only possible with changes, and not while they are being saved', async () => {
      expect(button(SAVE).disabled).toBe(true);
      changeTeam('River Runners', 'LEAVE');
      expect(button(SAVE).disabled).toBe(false);

      answerWith(failed);
      click(SAVE);
      expect(button('Saving Teams & Groups...').disabled).toBe(true);

      await screen.findByText(SAVE_ERROR);
      expect(button(SAVE).disabled).toBe(false);
    });

    it.each([
      ['the API fails', [failed]],
      ['the API does not update anything', [{ status: 200, data: { updated: false } }]],
      ['there is no connection', []]
    ])('shows an error and keeps the changes when %s', async (_reason, answers) => {
      const shown = { ...shownMemberships, 'River Runners': ['Non-Member'] };
      changeTeam('River Runners', 'LEAVE');
      answerWith(...answers);
      click(SAVE);

      expect(await screen.findByText(SAVE_ERROR)).toBeTruthy();
      expect(screen.queryByText(SAVED)).toBeNull();
      expect(shownTeams()).toEqual(shown);
      const [{ data }] = requests;

      // The same changes are sent again.
      expect(await save()).toEqual(data);
      expect(data).toMatchObject({ teams_left: ['river_runners'] });
      expect(screen.queryByText(SAVE_ERROR)).toBeNull();
      expect(screen.getByText(SAVED)).toBeTruthy();
    });

    it('offers to load the memberships again when that fails after they were saved', async () => {
      changeTeam('Hill Climbers', 'LEAVE');
      answerWith(saved, failed);
      click(SAVE);

      expect(await screen.findByText(RELOAD_ERROR)).toBeTruthy();
      expect(screen.queryByText(SAVE_ERROR)).toBeNull();

      requests.length = 0;
      fireEvent.click(screen.getByText('Retry'));
      await act(() => new Promise((resolve) => setTimeout(resolve, 10)));

      // The changes aren't sent a second time.
      expect(requests).toEqual([{ method: 'get', url: 'users/memberships/andy', data: undefined }]);
    });
  });
});
