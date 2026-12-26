/**
 * ForgotPassword component for users to enter their email address to request a
 * "forgot password code".
 *
 * I dont want you to be perfect, I want you to be... you.
 * @author Andrew Jarombek
 * @since 5/9/2020
 */

import React, { useRef } from 'react';

import NavBar from '../../components/shared/NavBar';
import ForgotPasswordBody from '../../components/forgot-password/ForgotPasswordBody';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import { useDashboardRedirect, useSetTitle } from '../../hooks/shared';

type Props = {};

const useStyles = createUseStyles(styles);

const ForgotPassword: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  const classes = useStyles();

  useDashboardRedirect();

  const ref = useRef(null);

  return (
    <div className={classes.forgotPassword} ref={ref}>
      <NavBar includeHeaders={['home', 'register', 'signIn', 'logo']} bodyRef={ref} />
      <ForgotPasswordBody />
    </div>
  );
};

export default ForgotPassword;
