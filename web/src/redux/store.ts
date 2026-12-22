/**
 * Build and configure the redux store, which holds the application state and handles
 * all state updates.
 * @author Andrew Jarombek
 * @since 5/1/2020
 */

import { legacy_createStore as createStore, applyMiddleware, Store, Action, Middleware } from 'redux';
import { createLogger } from 'redux-logger';
import { thunk, ThunkAction } from 'redux-thunk';
import reducer from './modules/reducers';
import { RootState } from './types';

export default function configureStore(): Store {
  const middleware: Middleware[] = [thunk];

  // The logger prints the whole state, so it is only for development.
  if (process.env.NODE_ENV !== 'production') {
    middleware.push(createLogger());
  }

  return createStore(reducer, applyMiddleware(...middleware));
}

export type AppThunk<ReturnType = void, State = RootState> = ThunkAction<ReturnType, State, unknown, Action<string>>;
