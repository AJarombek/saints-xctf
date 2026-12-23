/**
 * Component for a calendar that displays exercises.
 * @author Andrew Jarombek
 * @since 10/19/2020
 */

import React, { useMemo, useState } from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import Month from '../Month';
import type { Moment } from 'moment';
import moment from 'moment';
import { useRangeView } from '../../../hooks/shared';
import type { RangeViewExerciseType, RangeViewExerciseTypeFilters, UserMeta } from '../../../redux/types';
import DefaultErrorPopup from '../../shared/DefaultErrorPopup';

interface Props {
  rangeViews: RangeViewExerciseTypeFilters;
  filter: RangeViewExerciseType;
  user: UserMeta;
  month?: Moment;
}

const useStyles = createUseStyles(styles);

const Calendar: React.FunctionComponent<Props> = ({ rangeViews, filter, user, month = moment().startOf('month') }) => {
  const classes = useStyles();

  const [currentMonth, setCurrentMonth] = useState(month);

  const start = useMemo(() => {
    const startOfRange = currentMonth.clone().startOf('week');

    if (user.week_start === 'monday') {
      if (startOfRange.date() !== 1) {
        startOfRange.add(1, 'day');
      } else {
        startOfRange.subtract(6, 'day');
      }
    }

    return startOfRange;
  }, [currentMonth, user]);

  const end = useMemo(() => {
    return start.clone().add(6, 'weeks').subtract(1, 'day');
  }, [start]);

  const { items, error, clearError } = useRangeView(rangeViews, user?.username, filter, start, end);

  return (
    <>
      <div className={classes.calendar}>
        <div className={classes.monthNavigation}>
          <p data-cypress="prevMonth" onClick={(): void => setCurrentMonth(currentMonth.clone().subtract(1, 'month'))}>
            &#x34;
          </p>
          <h2 data-cypress="currentMonth">{currentMonth.format('MMMM YYYY')}</h2>
          <p data-cypress="nextMonth" onClick={(): void => setCurrentMonth(currentMonth.clone().add(1, 'month'))}>
            &#x35;
          </p>
        </div>
        <div className={classes.weekdays}>
          {Array(7)
            .fill(0)
            .map((_, i) => (
              <div key={i}>
                <p className={classes.weekdaysLong}>{start.clone().add(i, 'days').format('dddd')}</p>
                <p className={classes.weekdaysShort}>{start.clone().add(i, 'days').format('ddd')}</p>
              </div>
            ))}
          <div>
            <p>Total</p>
          </div>
        </div>
        <Month
          rangeViewItems={items}
          start={start}
          monthStart={currentMonth}
          monthEnd={currentMonth.clone().endOf('month')}
        />
      </div>
      {error && <DefaultErrorPopup message="Failed to retrieve calendar data" onClose={clearError} closeable={true} />}
    </>
  );
};

export default Calendar;
