/**
 * Container component for the edit exercise log page.
 * @author Andrew Jarombek
 * @since 9/5/2020
 */

import React, { useEffect, useMemo, useState } from 'react';
import type { RootState } from '../../redux/types';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import LogBody from '../../components/new-edit-log/LogBody';
import { getLog } from '../../redux/modules/logs';
import NotFound from '../../components/shared/NotFound/NotFound';
import SignedInPage from '../../components/shared/SignedInPage';
import { useSetTitle } from '../../hooks/shared';

type Props = {};

const useStyles = createUseStyles(styles);

const defaultHeaders = ['dashboard', 'profile', 'teams', 'createNewLog', 'signOut', 'logo'];

const EditLog: React.FunctionComponent<Props> = () => {
  const { id: logId } = useParams();
  useSetTitle('SaintsXCTF');

  const classes = useStyles();

  const dispatch = useDispatch();
  const logs = useSelector((state: RootState) => state.logs.items);

  const [logValidated, setLogValidated] = useState(false);
  const [errorNotFound, setErrorNotFound] = useState(false);

  useEffect(() => {
    if (logId) {
      dispatch(getLog(+logId));
    } else {
      setErrorNotFound(true);
    }

    setLogValidated(true);
  }, [dispatch, logId]);

  const log = useMemo(() => {
    return logs[logId];
  }, [logs, logId]);

  return (
    <SignedInPage className={classes.editLog} headers={defaultHeaders} ready={logValidated}>
      {(user) =>
        // A log that doesn't exist or couldn't be loaded has a serverError instead of its values.
        errorNotFound || log?.serverError ? <NotFound fullPage={true} /> : <LogBody user={user} existingLog={log} />
      }
    </SignedInPage>
  );
};

export default EditLog;
