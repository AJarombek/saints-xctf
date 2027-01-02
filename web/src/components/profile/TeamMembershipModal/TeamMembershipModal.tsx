/**
 * Component for a modal that allows users to join or leave teams.
 * @author Andrew Jarombek
 * @since 12/14/2020
 */

import React, { useMemo } from 'react';
import type { RootState, TeamMembership } from '../../../redux/types';
import { useSelector } from 'react-redux';
import MembershipModal from '../MembershipModal';

interface Props {
  team?: TeamMembership;
  onClose: () => void;
  onJoin: (teamName: string) => void;
  onLeave: (teamName: string) => void;
  show: boolean;
  joinedTeam: boolean;
  leftTeam: boolean;
  groupsJoined?: Set<string>;
  groupsLeft?: Set<string>;
}

const TeamMembershipsModal: React.FunctionComponent<Props> = ({
  team,
  onClose,
  onJoin,
  onLeave,
  show,
  joinedTeam,
  leftTeam,
  groupsJoined,
  groupsLeft,
}) => {
  const otherGroups = useSelector((state: RootState) => state.teams.team[team?.team_name]?.groups?.items ?? []);

  const joining = !team?.status;

  const groupsLeavingList = useMemo<string[]>(() => {
    if (!joining && team.groups) {
      const groupsLeftSet = groupsLeft ?? new Set<string>();
      const groupsJoinedSet = groupsJoined ?? new Set<string>();

      return team.groups
        .filter((group) => !groupsLeftSet.has(group.group_name))
        .map((group) => group.group_title)
        .concat(otherGroups.filter((group) => groupsJoinedSet.has(group.group_name)).map((group) => group.group_title));
    } else {
      return null;
    }
  }, [joining, team?.groups, groupsLeft, groupsJoined, otherGroups]);

  return (
    <MembershipModal
      cypress="teamMembershipModal"
      joining={joining}
      onClose={onClose}
      onConfirm={(): void => (joining ? onJoin : onLeave)(team.team_name)}
      show={show && !(joining ? joinedTeam : leftTeam)}
    >
      {joining ? (
        <p>
          Are you sure you want to request to join the team <b>{team?.title}</b>?
        </p>
      ) : (
        <>
          <p>
            Are you sure you want to leave the team <b>{team.title}</b>?{' '}
            {!!team.groups.length && 'You will also be removed from the following groups:'}
          </p>
          {!!groupsLeavingList?.length && (
            <p data-cypress="groupsLeaving">
              <b>{groupsLeavingList.reduce((acc, groupTitle) => `${acc}${groupTitle}, `, '').slice(0, -2)}</b>
            </p>
          )}
        </>
      )}
    </MembershipModal>
  );
};

export default TeamMembershipsModal;
