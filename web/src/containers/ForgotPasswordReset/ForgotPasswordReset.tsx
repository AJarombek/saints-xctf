/**
 * ForgotPasswordReset component for users to change their password when entering
 * a proper "forgot password code".
 *
 * You give and help me so much more than you think.
 * @author Andrew Jarombek
 * @since 5/18/2020
 */

import React, { useRef } from 'react';

import NavBar from '../../components/shared/NavBar';
import ForgotPasswordResetBody from '../../components/forgot-password/ForgotPasswordResetBody';
import { useDashboardRedirect, useSetTitle } from '../../hooks/shared';

type Props = {};

const ForgotPasswordReset: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  useDashboardRedirect();

  const ref = useRef(null);

  return (
    <div className="sxctf-forgot-password-reset" ref={ref}>
      <NavBar includeHeaders={['home', 'register', 'signIn', 'logo']} bodyRef={ref} />
      <ForgotPasswordResetBody />
    </div>
  );
};

export default ForgotPasswordReset;
