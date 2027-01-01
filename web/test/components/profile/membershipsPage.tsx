/**
 * Renders the teams and groups of a user's profile with a real store and a fake API, and reads and changes them like a
 * user does.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import React, { useState } from 'react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useSelector } from 'react-redux';
import PickTeams from '../../../src/components/profile/PickTeams';
import { getUserMembershipsSuccess } from '../../../src/redux/modules/profile';
import { Group, GroupMember, RootState, Team, TeamMembership } from '../../../src/redux/types';
import { answerWith, dispatch, requests } from '../../test-utils/apiStore';
import { button, click, enter, renderPage } from '../../test-utils/formPages';

export const SAVE = 'Save Teams & Groups';
export const SAVED = 'Team and group memberships updated!';
export const SAVE_ERROR = /^Failed to update your team and group memberships\./;
export const RELOAD_ERROR = /^Failed to retrieve your new team and group memberships\./;

export const saved = { status: 201, data: { updated: true } };
export const failed = { status: 500, data: { updated: false, error: "failed to update the user's memberships" } };

export const road: GroupMember = {
  group_name: 'road',
  group_title: 'Road Racers',
  group_id: 1,
  status: 'accepted',
  user: 'admin'
};

// A member of a team and one of its groups
export const riverRunners: TeamMembership = {
  team_name: 'river_runners',
  title: 'River Runners',
  status: 'accepted',
  user: 'user',
  groups: [road]
};

export const track: GroupMember = {
  group_name: 'track',
  group_title: 'Track Team',
  group_id: 2,
  status: 'pending',
  user: 'user'
};

// A request to join a team, without any groups
export const hillClimbers: TeamMembership = {
  team_name: 'hill_climbers',
  title: 'Hill Climbers',
  status: 'pending',
  user: 'user',
  groups: []
};

// Teams that the user isn't a member of
export const nightOwls: Team = { name: 'night_owls', title: 'Night Owls' };
export const earlyBirds: Team = { name: 'early_birds', title: 'Early Birds' };

const memberships = [riverRunners, hillClimbers];

// All groups of River Runners
export const riverRunnersGroups: Group[] = [
  { id: 1, group_name: 'road', group_title: 'Road Racers' },
  { id: 2, group_name: 'track', group_title: 'Track Team' }
];

// All groups of Hill Climbers
export const hillClimbersGroups: Group[] = [{ id: 3, group_name: 'trail', group_title: 'Trail Crew' }];

export const nothing = { teams_joined: [], teams_left: [], groups_joined: [], groups_left: [] };

// The part of the edit profile page that has the teams and groups
const MembershipsPage: React.FunctionComponent = () => {
  const [changesMade, setChangesMade] = useState(false);
  const userDetails = useSelector((state: RootState) => state.profile.users.andy);

  return (
    <PickTeams
      username="andy"
      userDetails={userDetails}
      membershipChangesMade={changesMade}
      setMembershipChangesMade={setChangesMade}
    />
  );
};

export const renderMemberships = (teams = memberships): void => {
  dispatch(getUserMembershipsSuccess('andy', teams));
  renderPage(<MembershipsPage />);
};

const find = (name: string, container: ParentNode = document): HTMLElement[] => [
  ...container.querySelectorAll<HTMLElement>(`[data-cypress="${name}"]`)
];

const team = (title: string): HTMLElement =>
  screen.getByText(title, { selector: '[data-cypress="pickTeamTitle"]' }).closest('[data-cypress="pickTeam"]');

const group = (teamTitle: string, title: string): HTMLElement =>
  within(team(teamTitle)).getByText(title).closest('[data-cypress="pickGroup"]');

// What is shown before there are any changes
export const shownMemberships = {
  'River Runners': ['Member - User', 'Road Racers: Accepted'],
  'Hill Climbers': ['Pending']
};

/**
 * Get what is shown for each team: its status, followed by its groups and their statuses.
 */
export const shownTeams = (): Record<string, string[]> =>
  Object.fromEntries(
    find('pickTeam').map((element) => [
      find('pickTeamTitle', element)[0].textContent,
      [
        find('pickTeamMemberTag', element)[0].firstChild.textContent,
        ...find('pickGroup', element).map(
          (groupElement) =>
            `${groupElement.firstChild.textContent}: ${/group(Accepted|Pending|NonMember)/.exec(groupElement.className)[1]}`
        )
      ]
    ])
  );

/**
 * Get the question that is asked before a team or group is joined or left, and null if there isn't one.
 */
export const question = (): string => {
  const [modal] = [...find('teamMembershipModal'), ...find('groupMembershipModal')];
  return modal ? [...modal.querySelectorAll('p')].slice(0, -2).map((p) => p.textContent.trim()).join(' ') : null;
};

export const clickTeam = (title: string): void => {
  fireEvent.click(find('pickTeamMemberTag', team(title))[0]);
};

export const clickGroup = (teamTitle: string, title: string): void => {
  fireEvent.click(within(group(teamTitle, title)).getByRole('button'));
};

/**
 * Click on a team, and answer the question with JOIN or LEAVE.
 */
export const changeTeam = (title: string, answer: 'JOIN' | 'LEAVE'): void => {
  clickTeam(title);
  click(answer);
};

/**
 * Click on a group, and answer the question with JOIN or LEAVE.
 */
export const changeGroup = (teamTitle: string, title: string, answer: 'JOIN' | 'LEAVE'): void => {
  clickGroup(teamTitle, title);
  click(answer);
};

/**
 * Show all groups of a team, which are loaded the first time.
 */
export const loadMore = async (teamTitle: string, groups: Group[]): Promise<void> => {
  answerWith({ status: 200, data: { team_groups: groups } });
  fireEvent.click(within(team(teamTitle)).getByText('Load More'));
  await within(team(teamTitle)).findByText(groups[groups.length - 1].group_title);
};

export const showLess = (teamTitle: string): void => {
  fireEvent.click(within(team(teamTitle)).getByText('Show Less'));
};

/**
 * Search for teams, and get the titles of the teams that are found.
 * @param expected The title of a team that is found.
 */
export const search = async (text: string, teams: Team[], expected = teams[0].title): Promise<string[]> => {
  answerWith({ status: 200, data: { teams } });
  enterSearch(text);
  await screen.findByText(expected, { selector: '[data-cypress="searchedTeam"] *' });
  return foundTeams();
};

export const enterSearch = (text: string): void => enter('Search Teams (eg. SaintsXCTF Alumni)', text);

export const foundTeams = (): string[] => find('searchedTeam').map((element) => element.firstChild.textContent);

/**
 * Add a team that was found to the teams of the profile, where it can be joined.
 */
export const addFoundTeam = (title: string): void => {
  fireEvent.click(screen.getByText(title, { selector: '[data-cypress="searchedTeam"] *' }));
};

/**
 * Save the changes, and get the body of the request.
 */
export const save = async (): Promise<unknown> => {
  requests.length = 0;
  answerWith(saved, { status: 200, data: { memberships } });
  click(SAVE);
  await waitFor(() => expect(button(SAVE).disabled).toBe(true));

  // The memberships are loaded again after they are saved.
  expect(requests).toEqual([
    { method: 'put', url: 'users/memberships/andy', data: expect.anything() },
    { method: 'get', url: 'users/memberships/andy', data: undefined }
  ]);
  return requests[0].data;
};
