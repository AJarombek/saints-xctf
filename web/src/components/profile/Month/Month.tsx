/**
 * Component for a month on the calendar.
 * @author Andrew Jarombek
 * @since 10/19/2020
 */

import React, { memo } from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import Week from '../Week';
import type { RangeViewItem } from '../../../redux/types';
import type moment from 'moment';

interface Props {
  rangeViewItems: RangeViewItem[];
  start: moment.Moment;
  monthStart: moment.Moment;
  monthEnd: moment.Moment;
}

const useStyles = createUseStyles(styles);

const Month: React.FunctionComponent<Props> = ({ rangeViewItems, start, monthStart, monthEnd }) => {
  const classes = useStyles();

  const weeks = Array(6)
    .fill(0)
    .map((_, i) => {
      const weekStart = start.clone().add(i, 'weeks');
      const first = weekStart.format('YYYY-MM-DD');
      const last = weekStart.clone().add(6, 'days').format('YYYY-MM-DD');
      return { weekStart, items: rangeViewItems.filter(({ date }) => date >= first && date <= last) };
    });

  return (
    <div className={classes.month}>
      {weeks.map(({ weekStart, items }) => (
        <Week
          key={weekStart.format('YYYY-MM-DD')}
          start={weekStart}
          monthStart={monthStart}
          monthEnd={monthEnd}
          rangeViewItems={items}
        />
      ))}
    </div>
  );
};

export default memo<Props>(Month);
