/**
 * Teams component representing a page that displays all the teams that a user is a member of.
 * @author Andrew Jarombek
 * @since 1/6/2021
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import SignedInPage from '../../components/shared/SignedInPage';
import { useScrollToTop, useSetTitle } from '../../hooks/shared';
import TeamsBody from '../../components/teams/TeamsBody/TeamsBody';

type Props = {};

const useStyles = createUseStyles(styles);

const defaultHeaders = ['dashboard', 'profile', 'createNewLog', 'signOut', 'logo'];

const Teams: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  useScrollToTop();

  const classes = useStyles();

  return (
    <SignedInPage className={classes.teams} headers={defaultHeaders}>
      {(user) => <TeamsBody user={user} />}
    </SignedInPage>
  );
};

export default Teams;
