/**
 * Unit tests for the {@link ../../src/client/pages/Home} component.
 * @author Andrew Jarombek
 * @since 2/16/2020
 */

import React from 'react';
import { render } from '@testing-library/react';
import Home from '../../../src/containers/Home/Home';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { thunk } from 'redux-thunk';

const mockStore = configureStore([thunk]);

let mockDay = 1;
jest.mock('moment', () => {
  return () => {
    return {
      dayOfYear: () => mockDay
    };
  };
});

describe('Home Unit Tests', () => {
  let store;

  beforeEach(() => {
    store = mockStore({
      auth: {
        auth: {},
        user: {}
      }
    });
  });

  it('renders', () => {
    const { container } = render(
      <MemoryRouter>
        <Provider store={store}>
          <Home />
        </Provider>
      </MemoryRouter>
    );
    expect(container.firstChild).not.toBeNull();
  });

  it("shows men's background picture on even days", () => {
    mockDay = 2;
    const { container } = render(
      <MemoryRouter>
        <Provider store={store}>
          <Home />
        </Provider>
      </MemoryRouter>
    );

    const img = container.querySelector('.sxctf-home-background-img');
    expect(img.getAttribute('src')).toEqual('/asset/mens-background.jpg');
  });

  it("shows women's background picture on odd days", () => {
    mockDay = 1;
    const { container } = render(
      <MemoryRouter>
        <Provider store={store}>
          <Home />
        </Provider>
      </MemoryRouter>
    );

    const img = container.querySelector('.sxctf-home-background-img');
    expect(img.getAttribute('src')).toEqual('/asset/womens-background.jpg');
  });
});
