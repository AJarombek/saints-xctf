/**
 * Admin page which lists all the groups.
 * @author Andrew Jarombek
 * @since 1/10/2021
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import SignedInPage from '../../components/shared/SignedInPage';
import { useScrollToTop, useSetTitle } from '../../hooks/shared';
import AdminBody from '../../components/admin/AdminBody';

type Props = {};

const useStyles = createUseStyles(styles);

const headers = ['dashboard', 'profile', 'teams', 'createNewLog', 'signOut', 'logo'];

const Admin: React.FunctionComponent<Props> = () => {
  useScrollToTop();
  useSetTitle('SaintsXCTF');

  const classes = useStyles();

  return (
    <SignedInPage className={classes.admin} headers={headers} adminOnly>
      {(user) => <AdminBody user={user} />}
    </SignedInPage>
  );
};

export default Admin;
