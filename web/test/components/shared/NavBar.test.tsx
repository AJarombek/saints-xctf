/**
 * Unit tests for the NavBar component.
 * @author Andrew Jarombek
 * @since 3/20/2020
 */

import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { thunk } from 'redux-thunk';
import NavBar from '../../../src/components/shared/NavBar';
import { emptyStore } from '../../test-utils/storeMocks';

const mockStore = configureStore([thunk]);

// I hope you are healthy and doing okay, and that your loved ones are doing the same.  I'm
// guessing you are still able to spend this time with those you love,
// which makes me happy for you :).

const Location = () => {
  const { pathname, hash } = useLocation();
  return <p data-testid="location">{`${pathname}${hash}`}</p>;
};

const renderNavBar = (): HTMLElement => {
  const { container } = render(
    <MemoryRouter initialEntries={['/start']}>
      <Provider store={mockStore(emptyStore)}>
        <NavBar includeHeaders={['about', 'testimonials', 'register', 'signIn', 'logo']} bodyRef={React.createRef()} />
        <Location />
      </Provider>
    </MemoryRouter>
  );

  return container;
};

const currentLocation = (): string => screen.getByTestId('location').textContent;

describe('NavBar', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    Element.prototype.scrollIntoView = jest.fn();
  });

  it.each([
    ['About', '/#about'],
    ['Testimonials', '/#testimonials'],
    ['Register', '/register'],
    ['Sign In', '/signin'],
  ])('the %s button leads to %s', (name, location) => {
    const buttons = renderNavBar().querySelector<HTMLElement>('.sxctf-nav-buttons');

    fireEvent.click(within(buttons).getByText(name));
    expect(currentLocation()).toBe(location);
  });

  it.each([
    ['About', '/start#about'],
    ['Testimonials', '/start#testimonials'],
    ['Register', '/register'],
    ['Sign In', '/signin'],
  ])('the %s item in the mobile dropdown leads to %s', (name, location) => {
    const dropdown = renderNavBar().querySelector<HTMLElement>('.sxctf-nav-dropdown');

    fireEvent.click(within(dropdown).getByText(name));
    expect(currentLocation()).toBe(location);
  });

  it.each(['.sxctf-logo img', '.sxctf-nav-bar h1', '.mobile-dropdown-logo'])('%s leads to the home page', (selector) => {
    fireEvent.click(renderNavBar().querySelector(selector));
    expect(currentLocation()).toBe('/');
  });

  it('has a working mobile dropdown', () => {
    const container = renderNavBar();
    const dropdown = container.querySelector('.sxctf-nav-dropdown');

    expect(dropdown.classList).toContain('sxctf-nav-dropdown-hidden');
    fireEvent.click(container.querySelector('.aj-mobile-hamburger'));
    expect(dropdown.classList).toContain('sxctf-nav-dropdown-visible');
  });

  it('scrolls to the section in the URL', () => {
    const container = renderNavBar();
    const section = document.createElement('div');
    section.id = 'about';
    container.append(section);
    window.location.hash = '#about';

    fireEvent.click(within(container.querySelector<HTMLElement>('.sxctf-nav-buttons')).getByText('About'));
    expect(section.scrollIntoView).toHaveBeenCalledTimes(1);
  });
});
