/**
 * Component for a modal that allows users to join or leave groups.
 * @author Andrew Jarombek
 * @since 12/16/2020
 */

import type { GroupMember } from '../../../redux/types';
import React, { memo } from 'react';
import MembershipModal from '../MembershipModal';

interface Props {
  group?: GroupMember;
  onClose: () => void;
  onJoin: (groupName: string) => void;
  onLeave: (groupName: string) => void;
  show: boolean;
  joinedGroup: boolean;
  leftGroup: boolean;
}

const GroupMembershipsModal: React.FunctionComponent<Props> = ({
  group,
  onClose,
  onJoin,
  onLeave,
  show,
  joinedGroup,
  leftGroup,
}) => {
  const joining = !group?.status;

  return (
    <MembershipModal
      cypress="groupMembershipModal"
      joining={joining}
      onClose={onClose}
      onConfirm={(): void => (joining ? onJoin : onLeave)(group.group_name)}
      show={show && !(joining ? joinedGroup : leftGroup)}
    >
      <p>
        {`Are you sure you want to ${joining ? 'request to join' : 'leave'} the group `}
        <b>{group?.group_title}</b>?
      </p>
    </MembershipModal>
  );
};

export default memo<Props>(GroupMembershipsModal);
