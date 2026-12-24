/**
 * Admin page for a group.
 * @author Andrew Jarombek
 * @since 1/10/2021
 */

import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import type { GroupMeta, RootState } from '../../redux/types';
import SignedInPage from '../../components/shared/SignedInPage';
import { useSetTitle } from '../../hooks/shared';
import GroupAdminBody from '../../components/group-admin/GroupAdminBody/GroupAdminBody';
import { useParams } from 'react-router-dom';

type Props = {};

const useStyles = createUseStyles(styles);

const headers = ['dashboard', 'profile', 'teams', 'createNewLog', 'admin', 'signOut', 'logo'];

const GroupAdmin: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  const classes = useStyles();

  const groups = useSelector((state: RootState) => state.groups?.group);

  const { id: groupId } = useParams();

  const group: GroupMeta = useMemo(() => {
    return groups ? groups[groupId] : null;
  }, [groups, groupId]);

  return (
    <SignedInPage className={classes.groupAdmin} headers={headers} adminOnly>
      {() => <GroupAdminBody group={group} groupId={+groupId} />}
    </SignedInPage>
  );
};

export default GroupAdmin;
