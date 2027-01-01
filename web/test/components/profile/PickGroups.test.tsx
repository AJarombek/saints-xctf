/**
 * Unit tests for joining and leaving the groups of a team on the profile page.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import { act, cleanup } from '@testing-library/react';
import { requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click } from '../../test-utils/formPages';
import {
  addFoundTeam,
  changeGroup,
  changeTeam,
  clickGroup,
  hillClimbersGroups,
  loadMore,
  nightOwls,
  nothing,
  question,
  renderMemberships,
  riverRunners,
  riverRunnersGroups,
  road,
  save,
  SAVE,
  search,
  showLess,
  shownMemberships,
  shownTeams,
  track
} from './membershipsPage';

describe('PickGroups', () => {
  setupApiStore();

  beforeEach(() => {
    renderMemberships();
  });

  it("shows a team's other groups on request", async () => {
    await loadMore('River Runners', riverRunnersGroups);
    expect(requests).toEqual([{ method: 'get', url: 'teams/groups/river_runners', data: undefined }]);
    expect(shownTeams()).toEqual({
      ...shownMemberships,
      'River Runners': ['Member - User', 'Road Racers: Accepted', 'Track Team: NonMember']
    });

    showLess('River Runners');
    expect(shownTeams()).toEqual(shownMemberships);

    // They are only loaded once.
    await loadMore('River Runners', riverRunnersGroups);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(requests).toHaveLength(1);
  });

  describe('joining a group', () => {
    beforeEach(async () => {
      await loadMore('River Runners', riverRunnersGroups);
    });

    it('asks first, and sends the request to join when it is saved', async () => {
      clickGroup('River Runners', 'Track Team');
      expect(question()).toBe('Are you sure you want to request to join the group Track Team?');
      expect(button(SAVE).disabled).toBe(true);

      click('JOIN');
      expect(question()).toBeNull();
      expect(shownTeams()['River Runners']).toEqual(['Member - User', 'Road Racers: Accepted', 'Track Team: Pending']);
      expect(await save()).toEqual({
        ...nothing,
        groups_joined: [{ team_name: 'river_runners', group_name: 'track' }]
      });
    });

    it('changes nothing when the question is cancelled', () => {
      clickGroup('River Runners', 'Track Team');
      click('CANCEL');

      expect(question()).toBeNull();
      expect(shownTeams()['River Runners']).toContain('Track Team: NonMember');
      expect(button(SAVE).disabled).toBe(true);
    });

    it('can be undone before it is saved', async () => {
      await loadMore('Hill Climbers', hillClimbersGroups);
      changeGroup('River Runners', 'Track Team', 'JOIN');
      changeGroup('Hill Climbers', 'Trail Crew', 'JOIN');
      clickGroup('River Runners', 'Track Team');

      expect(question()).toBeNull();
      expect(shownTeams()).toEqual({
        'River Runners': ['Member - User', 'Road Racers: Accepted', 'Track Team: NonMember'],
        'Hill Climbers': ['Pending', 'Trail Crew: Pending']
      });
      expect(await save()).toEqual({
        ...nothing,
        groups_joined: [{ team_name: 'hill_climbers', group_name: 'trail' }]
      });
    });
  });

  it('can join groups of a team together with the team', async () => {
    await search('o', [nightOwls]);
    addFoundTeam('Night Owls');
    changeTeam('Night Owls', 'JOIN');
    await loadMore('Night Owls', [
      { id: 4, group_name: 'midnight', group_title: 'Midnight Milers' },
      { id: 5, group_name: 'dusk', group_title: 'Dusk Joggers' }
    ]);
    changeGroup('Night Owls', 'Midnight Milers', 'JOIN');
    changeGroup('Night Owls', 'Dusk Joggers', 'JOIN');

    expect(await save()).toEqual({
      ...nothing,
      teams_joined: ['night_owls'],
      groups_joined: [
        { team_name: 'night_owls', group_name: 'midnight' },
        { team_name: 'night_owls', group_name: 'dusk' }
      ]
    });
  });

  describe('leaving a group', () => {
    it('sends every group that is left, with an accepted or a pending membership', async () => {
      cleanup();
      renderMemberships([{ ...riverRunners, groups: [road, track] }]);
      changeGroup('River Runners', 'Road Racers', 'LEAVE');
      changeGroup('River Runners', 'Track Team', 'LEAVE');

      expect(await save()).toEqual({
        ...nothing,
        groups_left: [
          { team_name: 'river_runners', group_name: 'road' },
          { team_name: 'river_runners', group_name: 'track' }
        ]
      });
    });

    it('asks first, and sends the request to leave when it is saved', async () => {
      clickGroup('River Runners', 'Road Racers');
      expect(question()).toBe('Are you sure you want to leave the group Road Racers?');
      expect(button(SAVE).disabled).toBe(true);

      click('LEAVE');
      expect(question()).toBeNull();
      expect(shownTeams()).toEqual({ ...shownMemberships, 'River Runners': ['Member - User', 'Road Racers: NonMember'] });
      expect(await save()).toEqual({
        ...nothing,
        groups_left: [{ team_name: 'river_runners', group_name: 'road' }]
      });
    });

    it('changes nothing when the question is cancelled', () => {
      clickGroup('River Runners', 'Road Racers');
      click('CANCEL');

      expect(question()).toBeNull();
      expect(shownTeams()).toEqual(shownMemberships);
      expect(button(SAVE).disabled).toBe(true);
    });

    it('can be undone before it is saved', async () => {
      await loadMore('River Runners', riverRunnersGroups);
      changeGroup('River Runners', 'Road Racers', 'LEAVE');
      changeGroup('River Runners', 'Track Team', 'JOIN');
      clickGroup('River Runners', 'Road Racers');

      expect(question()).toBeNull();
      expect(shownTeams()['River Runners']).toEqual(['Member - User', 'Road Racers: Accepted', 'Track Team: Pending']);
      expect(await save()).toEqual({
        ...nothing,
        groups_joined: [{ team_name: 'river_runners', group_name: 'track' }]
      });
    });
  });
});
