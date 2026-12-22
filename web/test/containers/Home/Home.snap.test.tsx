/**
 * Snapshot test for the {@link ../../src/container/Home/Home} component.
 * @author Andrew Jarombek
 * @since 2/16/2020
 */

import React from 'react';
import Home from '../../../src/containers/Home/Home';
import renderer from '../../test-utils/renderer';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { thunk } from 'redux-thunk';
import { emptyStore } from '../../test-utils/storeMocks';
import { Store } from 'redux';
import Mock = jest.Mock;

const mockStore = configureStore([thunk]);

// Mock react router's useHistory() hook before the tests execute.
jest.mock('react-router-dom', () => {
  const historyObj = {
    push: jest.fn()
  };

  return {
    ...jest.requireActual('react-router-dom'),
    useHistory: (): { push: Mock } => historyObj
  };
});

type MomentMock = {
  dayOfYear: () => number;
};

jest.mock('moment', () => {
  return (): MomentMock => {
    return {
      dayOfYear: (): number => 2
    };
  };
});

describe('Home Snapshot Tests', () => {
  let store: Store;

  beforeEach(() => {
    store = mockStore(emptyStore);
  });

  it('renders correctly', () => {
    const tree = renderer
      .create(
        <MemoryRouter>
          <Provider store={store}>
            <Home />
          </Provider>
        </MemoryRouter>
      )
      .toJSON();
    expect(tree).toMatchSnapshot();
  });
});
