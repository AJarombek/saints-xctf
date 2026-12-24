/**
 * Container component for the create new exercise log page.
 * @author Andrew Jarombek
 * @since 8/15/2020
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import LogBody from '../../components/new-edit-log/LogBody';
import SignedInPage from '../../components/shared/SignedInPage';
import { useSetTitle } from '../../hooks/shared';

type Props = {};

const useStyles = createUseStyles(styles);

const defaultHeaders = ['dashboard', 'profile', 'teams', 'createNewLog', 'signOut', 'logo'];

const NewLog: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  const classes = useStyles();

  return (
    <SignedInPage className={classes.newLog} headers={defaultHeaders}>
      {(user) => <LogBody user={user} />}
    </SignedInPage>
  );
};

export default NewLog;
