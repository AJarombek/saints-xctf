/**
 * Home component displayed when no user is singed in and the website is accessed.
 * @author Andrew Jarombek
 * @since 1/12/2020
 */

import React, { useRef } from 'react';
import moment from 'moment';

import NavBar from '../../components/shared/NavBar';
import HomeBody from '../../components/home/HomeBody';
import HomeAbout from '../../components/home/HomeAbout';
import HomeApps from '../../components/home/HomeApps';
import HomeTestimonials from '../../components/home/HomeTestimonials';
import HomeFooter from '../../components/home/HomeFooter';
import { useDashboardRedirect, useSetTitle } from '../../hooks/shared';

type Props = {};

const Home: React.FunctionComponent<Props> = () => {
  useSetTitle('SaintsXCTF');

  const signedIn = useDashboardRedirect();

  const ref = useRef(null);

  const day = moment().dayOfYear();
  const mobileBackgroundPicture = day % 2 === 0 ? '/asset/mens-background.jpg' : '/asset/womens-background.jpg';

  if (!signedIn) {
    return (
      <div className="sxctf-home" ref={ref}>
        <NavBar
          includeHeaders={['about', 'testimonials', 'register', 'signIn', 'logo']}
          bodyRef={ref}
          dryTheme="transparent"
          stickyTheme="light"
          dryDropdownTheme="dark"
          stickyDropdownTheme="light"
          dryDropdownHeaderTheme="dark"
          stickyDropdownHeaderTheme="light"
        />
        <HomeBody />
        <div className="sxctf-home-overlay"> </div>
        <img className="sxctf-home-background-img" src={mobileBackgroundPicture} alt="" />
        <video
          className="sxctf-home-background-video"
          src="/asset/saintsxctf-vid.mp4"
          autoPlay
          loop
          muted
          playsInline
        />
        <HomeAbout />
        <HomeApps />
        <HomeTestimonials />
        <HomeFooter />
      </div>
    );
  } else {
    return <div className="sxctf-home"> </div>;
  }
};

export default Home;
