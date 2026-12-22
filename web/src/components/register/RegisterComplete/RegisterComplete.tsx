/**
 * Component for displaying to a new user that their registration is complete.
 * @author Andrew Jarombek
 * @since 2/23/2021
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import { useNavigate } from 'react-router-dom';

const useStyles = createUseStyles(styles);

const RegisterComplete: React.FunctionComponent = () => {
  const classes = useStyles();

  const navigate = useNavigate();

  return (
    <div className={classes.registerComplete} data-cypress="registerComplete">
      <div className={classes.checkedIcon}>
        <p>&#x4e;</p>
      </div>
      <h5 className={classes.successDescription}>
        You are registered! A welcome email was sent to your email address.
      </h5>
      <p
        className={classes.signInLink}
        data-cypress="signInLink"
        onClick={(): void | Promise<void> => navigate('/signin')}
      >
        Sign In
      </p>
    </div>
  );
};

export default RegisterComplete;
