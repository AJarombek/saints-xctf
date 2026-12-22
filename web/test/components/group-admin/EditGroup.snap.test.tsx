/**
 * Snapshot test for the EditGroup component.
 * @author Andrew Jarombek
 * @since 3/5/2021
 */

import React from 'react';
import renderer from '../../test-utils/renderer';
import { Store } from 'redux';
import { emptyStore } from '../../test-utils/storeMocks';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { thunk } from 'redux-thunk';
import EditGroup from '../../../src/components/group-admin/EditGroup';
import { alumni } from '../../test-utils/groupMocks';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

const mockStore = configureStore([thunk]);

describe('EditGroup Snapshot Tests', () => {
  let store: Store;

  beforeEach(() => {
    store = mockStore(emptyStore);
  });

  it('renders correctly', () => {
    const router = createMemoryRouter([{ path: '/', element: <EditGroup group={alumni} /> }]);
    const tree = renderer
      .create(
        <Provider store={store}>
          <RouterProvider router={router} />
        </Provider>,
        { createNodeMock: () => ({ style: {} }) }
      )
      .toJSON();
    expect(tree).toMatchSnapshot();
  });
});
