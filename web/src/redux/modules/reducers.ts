import type { Reducer } from 'redux';
import { combineReducers } from 'redux';

import auth from './auth';
import registration from './registration';
import logs from './logs';
import memberships from './memberships';
import notifications from './notifications';
import profile from './profile';
import rangeView from './rangeView';
import teams from './teams';
import groups from './groups';

const reducer = combineReducers({
  auth,
  registration,
  logs,
  memberships,
  notifications,
  profile,
  rangeView,
  teams,
  groups,
});

export default reducer as unknown as Reducer;
