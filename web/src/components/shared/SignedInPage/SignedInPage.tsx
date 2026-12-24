/**
 * Frame of a page that only signed in users see: the navigation bar, the page's body and the footer.  People who
 * aren't signed in are sent to the home page, as are people who aren't admins on an admin page.
 * @author Andrew Jarombek
 * @since 12/24/2026
 */

import React, { type ReactNode, useRef } from 'react';
import { useSelector } from 'react-redux';
import type { RootState, UserMeta } from '../../../redux/types';
import { userAuthenticated } from '../../../utils/auth';
import { useAdminCheck, useHeaders, useSignInCheck } from '../../../hooks/shared';
import NavBar from '../NavBar';
import HomeFooter from '../../home/HomeFooter/HomeFooter';

type Props = {
  className: string;
  // The navigation bar's headers.  Pages for everyone get an 'admin' header added for admins.
  headers: string[];
  adminOnly?: boolean;
  // False while the page is still deciding what to show, which renders nothing.
  ready?: boolean;
  children: (user: UserMeta) => ReactNode;
};

const SignedInPage: React.FunctionComponent<Props> = ({
  className,
  headers,
  adminOnly = false,
  ready = true,
  children,
}) => {
  const auth = useSelector((state: RootState) => state.auth.auth);
  const users = useSelector((state: RootState) => state.auth.user);

  const ref = useRef(null);

  useSignInCheck();
  const isAdmin = useAdminCheck(adminOnly);
  const headersForAdmins = useHeaders(headers, isAdmin);

  if (userAuthenticated(users, auth.signedInUser) && ready && (!adminOnly || isAdmin)) {
    const user = users[auth.signedInUser]?.user;
    return (
      <div className={className} ref={ref}>
        <NavBar includeHeaders={adminOnly ? headers : headersForAdmins} user={user} bodyRef={ref} />
        {children(user)}
        <HomeFooter showContactUs={false} />
      </div>
    );
  } else {
    return null;
  }
};

export default SignedInPage;
