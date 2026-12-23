/**
 * Component for a tab on the profile page which shows a weekly progression chart of a user's workouts.
 * @author Andrew Jarombek
 * @since 10/18/2020
 */

import React, { useMemo, useState } from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import type {
  ExerciseFilters,
  RangeViewExerciseType,
  RangeViewExerciseTypeFilters,
  UserMeta,
} from '../../../redux/types';
import FilterButtons from '../../shared/FilterButtons';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FeelColors } from '../../../styles/colors';
import { useExerciseFilter, useRangeView } from '../../../hooks/shared';
import moment from 'moment';
import DefaultErrorPopup from '../../shared/DefaultErrorPopup';

interface Props {
  rangeViews: RangeViewExerciseTypeFilters;
  user: UserMeta;
}

type WeeklyChartData = {
  name: string;
  miles: number;
  feel: number;
};

const useStyles = createUseStyles(styles);

const WeeklyChart: React.FunctionComponent<Props> = ({ rangeViews, user }) => {
  const classes = useStyles();

  const [selectedFilters, setSelectedFilters] = useState<ExerciseFilters>({
    run: true,
    bike: false,
    swim: false,
    other: false,
  });

  const filter: RangeViewExerciseType = useExerciseFilter(selectedFilters);

  const end = useMemo(() => {
    const endOfRange = moment().endOf('week');

    if (user.week_start === 'monday') {
      endOfRange.add(1, 'day');
    }

    return endOfRange;
  }, [user.week_start]);

  const start = useMemo(() => {
    return end.clone().subtract(8, 'weeks').add(1, 'day');
  }, [end]);

  const { items, error, clearError } = useRangeView(rangeViews, user?.username, filter, start, end);

  const weeklyData: WeeklyChartData[] = useMemo(
    () =>
      Array(8)
        .fill(0)
        .map((_, i) => {
          const weekStart = start.clone().add(i, 'weeks');
          const first = weekStart.format('YYYY-MM-DD');
          const last = weekStart.clone().add(6, 'days').format('YYYY-MM-DD');
          const week = items.filter(({ date }) => date >= first && date <= last);

          return {
            name: weekStart.format('MMM. Do'),
            miles: week.reduce((total, item) => total + item.miles, 0),
            feel: Math.round(week.reduce((total, item) => total + item.feel, 0) / week.length),
          };
        }),
    [items, start],
  );

  return (
    <>
      <div className={classes.weeklyChart} id="weeklyChart">
        <div className={classes.filters}>
          <p className={classes.filterTitle}>Chart Filters:</p>
          <FilterButtons selectedFilters={selectedFilters} setSelectedFilters={setSelectedFilters} />
        </div>
        <div>
          <ResponsiveContainer height={500} width="100%">
            <BarChart data={weeklyData} className={classes.chart}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip
                labelFormatter={(label: string): string => `Week of ${label}`}
                formatter={(value: string): Array<string> => [(+value).toFixed(2), 'Miles']}
                separator=": "
                cursor={false}
              />
              <Bar dataKey="miles">
                {weeklyData.map((entry, index) => (
                  <Cell key={index} fill={FeelColors[entry.feel - 1]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      {error && <DefaultErrorPopup message="Failed to retrieve chart data" onClose={clearError} />}
    </>
  );
};

export default WeeklyChart;
