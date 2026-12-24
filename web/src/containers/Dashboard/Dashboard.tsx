/**
 * Dashboard component displayed when a user is signed in.  Shows an overview of user activity.
 * @author Andrew Jarombek
 * @since 5/9/2020
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import DashboardBody from '../../components/dashboard/DashboardBody/DashboardBody';
import SignedInPage from '../../components/shared/SignedInPage';
import { useScrollToTop, useSetTitle } from '../../hooks/shared';

type Props = {};

const useStyles = createUseStyles(styles);

const defaultHeaders = ['profile', 'teams', 'createNewLog', 'signOut', 'logo'];

const Dashboard: React.FunctionComponent<Props> = () => {
  useScrollToTop();
  useSetTitle('SaintsXCTF');

  const classes = useStyles();

  return (
    <SignedInPage className={classes.dashboard} headers={defaultHeaders}>
      {(user) => <DashboardBody user={user} />}
    </SignedInPage>
  );
};

export default Dashboard;
