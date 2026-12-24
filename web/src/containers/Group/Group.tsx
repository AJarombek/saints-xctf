/**
 * Group component displaying details about a group within a team.
 * @author Andrew Jarombek
 * @since 1/6/2021
 */

import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import type { GroupMeta, RootState } from '../../redux/types';
import SignedInPage from '../../components/shared/SignedInPage';
import GroupBody from '../../components/group/GroupBody';
import { useScrollToTop, useSetTitle } from '../../hooks/shared';
import { useParams } from 'react-router-dom';

type Props = {};

const useStyles = createUseStyles(styles);

const defaultHeaders = ['dashboard', 'profile', 'teams', 'createNewLog', 'signOut', 'logo'];

const Group: React.FunctionComponent<Props> = () => {
  useScrollToTop();

  const { id: groupId } = useParams();
  const classes = useStyles();

  const groups = useSelector((state: RootState) => state.groups?.group);

  const group: GroupMeta = useMemo(() => {
    return groups ? groups[groupId] : null;
  }, [groupId, groups]);

  useSetTitle(group?.group_title ? `${group.group_title} | SaintsXCTF` : 'SaintsXCTF');

  return (
    <SignedInPage className={classes.group} headers={defaultHeaders}>
      {(user) => <GroupBody user={user} group={group} />}
    </SignedInPage>
  );
};

export default Group;
