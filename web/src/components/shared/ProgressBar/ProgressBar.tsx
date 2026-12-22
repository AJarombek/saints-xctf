/**
 * ProgressBar component.
 * @author Andrew Jarombek
 * @since 2/11/2021
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import classNames, { Argument } from 'classnames';

interface Props {
  progress: number;
  inProgress: boolean;
  className?: Argument;
}

const useStyles = createUseStyles(styles);

const ProgressBar: React.FunctionComponent<Props> = ({ progress, inProgress, className }) => {
  const classes = useStyles({ progress, inProgress });

  return (
    <div className={classNames(classes.progressBar, className)}>
      <div className={classNames(classes.bar, classes.barFull)} />
      <div className={classNames(classes.bar, classes.barProgress)} />
    </div>
  );
};

export default ProgressBar;
