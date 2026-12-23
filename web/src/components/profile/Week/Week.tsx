/**
 * Component for a week on the calendar.
 * @author Andrew Jarombek
 * @since 10/19/2020
 */

import React, { memo } from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import type moment from 'moment';
import Day from '../Day';
import WeekTotal from '../WeekTotal';
import type { RangeViewItem } from '../../../redux/types';

interface Props {
  start: moment.Moment;
  monthStart: moment.Moment;
  monthEnd: moment.Moment;
  rangeViewItems: RangeViewItem[];
}

const useStyles = createUseStyles(styles);

const Week: React.FunctionComponent<Props> = ({ start, monthStart, monthEnd, rangeViewItems }) => {
  const classes = useStyles();

  return (
    <div className={classes.week} data-cypress="week">
      {Array(7)
        .fill(0)
        .map((_, i) => {
          const date = start.clone().add(i, 'days');
          const item = rangeViewItems.find((rangeViewItem) => rangeViewItem.date === date.format('YYYY-MM-DD'));
          return (
            <Day
              key={i}
              date={date}
              monthStart={monthStart}
              monthEnd={monthEnd}
              miles={item?.miles}
              feel={item?.feel}
            />
          );
        })}
      <WeekTotal rangeViewItems={rangeViewItems} />
    </div>
  );
};

export default memo<Props>(Week);
