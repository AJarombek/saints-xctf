/**
 * Container component for the exercise log page.
 * @author Andrew Jarombek
 * @since 2/17/2021
 */

import React, { useEffect, useMemo } from 'react';
import type { RootState } from '../../redux/types';
import { useDispatch, useSelector } from 'react-redux';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import SignedInPage from '../../components/shared/SignedInPage';
import { useSetTitle } from '../../hooks/shared';
import { useParams } from 'react-router-dom';
import ExerciseLog from '../../components/shared/ExerciseLog';
import { getLog } from '../../redux/modules/logs';
import NotFound from '../../components/shared/NotFound';
import { AJLoadingDots } from 'jarombek-react-components';

type Props = {};

const useStyles = createUseStyles(styles);

const defaultHeaders = ['dashboard', 'profile', 'teams', 'createNewLog', 'signOut', 'logo'];

const Log: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  const classes = useStyles();

  const { id: logId } = useParams();

  const dispatch = useDispatch();
  const logs = useSelector((state: RootState) => state.logs.items);

  useEffect(() => {
    if (logId) {
      dispatch(getLog(+logId));
    }
  }, [dispatch, logId]);

  const log = useMemo(() => {
    return logs[logId];
  }, [logs, logId]);

  const errorNotFound = useMemo(() => {
    return !logId || log?.serverError;
  }, [log?.serverError, logId]);

  return (
    <SignedInPage className={classes.log} headers={defaultHeaders}>
      {(user) =>
        errorNotFound ? (
          <NotFound fullPage={true} />
        ) : (
          <div className={classes.logBody}>
            {!!log?.log_id && <ExerciseLog log={log} user={user} inFeed={false} />}
            {!log && (
              <div className={classes.loading}>
                <AJLoadingDots />
              </div>
            )}
          </div>
        )
      }
    </SignedInPage>
  );
};

export default Log;
