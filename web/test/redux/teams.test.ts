/**
 * Tests for the teams Redux module.
 * @author Andrew Jarombek
 * @since 12/23/2026
 */

import { getTeam, getTeamGroups, searchTeams } from '../../src/redux/modules/teams';
import { answerWith, dispatch, getState, requests, setupApiStore, testRequests } from '../test-utils/apiStore';
import { alumni } from '../test-utils/groupMocks';

const team = { name: 'saintsxctf', title: 'SaintsXCTF' };

describe('teams', () => {
  setupApiStore();

  testRequests([
    {
      name: 'getTeam',
      start: (id) => getTeam(`team${id}`),
      select: (state, id) => state.teams.team[`team${id}`],
      data: { team }
    },
    {
      name: 'getTeamGroups',
      start: (id) => getTeamGroups(`team${id}`),
      select: (state, id) => state.teams.team[`team${id}`].groups,
      data: { team_groups: [alumni] }
    },
    {
      name: 'searchTeams',
      start: (id) => searchTeams(`text${id}`),
      select: (state, id) => state.teams.search[`text${id}`],
      data: { teams: [team] }
    }
  ]);

  it('gets a team and its groups', async () => {
    answerWith({ status: 200, data: { team } });
    await dispatch(getTeam('saintsxctf'));
    answerWith({ status: 200, data: { team_groups: [alumni] } });
    await dispatch(getTeamGroups('saintsxctf'));

    expect(requests.map(({ url }) => url)).toEqual(['teams/saintsxctf', 'teams/groups/saintsxctf']);
    expect(getState().teams.team.saintsxctf).toMatchObject({ ...team, groups: { items: [alumni] } });
  });

  it('finds teams', async () => {
    answerWith({ status: 200, data: { teams: [team] } });
    await dispatch(searchTeams('saints'));

    expect(requests[0].url).toBe('teams/search/saints/6');
    expect(getState().teams.search.saints.items).toEqual([team]);
  });

  it('does not add a team for a failed search', async () => {
    await dispatch(searchTeams('saints'));
    expect(getState().teams.team).toEqual({});
  });
});
