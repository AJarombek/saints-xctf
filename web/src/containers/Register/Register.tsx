/**
 * Register component for people to create new accounts.
 * @author Andrew Jarombek
 * @since 5/9/2020
 */

import React, { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';

import NavBar from '../../components/shared/NavBar';
import RegisterBody from '../../components/register/RegisterBody/RegisterBody';
import type { RootState } from '../../redux/types';
import { useDashboardRedirect, useSetTitle } from '../../hooks/shared';

type Props = {};

const Register: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  const location = useLocation();

  const registration = useSelector((state: RootState) => state.registration);

  const [stage, setStage] = useState(registration.stage || 0);
  const ref = useRef(null);

  // In the development environment, stages can be skipped by adding the 'stage' query parameter
  // to the URL.
  if (process.env.NODE_ENV === 'local') {
    const urlStage = new URLSearchParams(location.search).get('stage');

    if (urlStage) {
      setStage(+urlStage);
    }
  }

  useDashboardRedirect();

  useEffect(() => {
    setStage(registration.stage);
  }, [registration.stage]);

  return (
    <div className="sxctf-register" ref={ref}>
      <NavBar includeHeaders={['home', 'signIn', 'logo']} bodyRef={ref} />
      <RegisterBody stage={stage} />
    </div>
  );
};

export default Register;
