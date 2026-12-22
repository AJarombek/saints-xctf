/**
 * Unit tests for the hook that loads exercise totals.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

import { renderHook } from '@testing-library/react';
import moment from 'moment';
import { useRangeView } from '../../src/hooks/shared';

const mockDispatch = jest.fn(() => Promise.resolve(true));
jest.mock('react-redux', () => ({ useDispatch: () => mockDispatch, useSelector: jest.fn() }));

const start = moment('2024-01-01');
const end = moment('2024-02-11');
const rangeViews: any = {
  r: {
    '2024-01-01:2024-02-11': {
      items: [
        { date: 'Mon, 01 Jan 2024 00:00:00 GMT', miles: 5, feel: 5 },
        { date: 'Sun, 07 Jan 2024 00:00:00 GMT', miles: 6, feel: 6 },
      ],
    },
  },
};

describe('useRangeView', () => {
  beforeEach(() => mockDispatch.mockClear());

  it('keeps the date from the API in every time zone', () => {
    const { result } = renderHook(() => useRangeView(rangeViews, 'andy', 'r', start, end));
    expect(result.current.items.map(({ date }) => date)).toEqual(['2024-01-01', '2024-01-07']);
  });

  it('loads again when shown again, even if the range is already in the store', () => {
    renderHook(() => useRangeView(rangeViews, 'andy', 'r', start, end)).unmount();
    renderHook(() => useRangeView(rangeViews, 'andy', 'r', start, end));
    expect(mockDispatch).toHaveBeenCalledTimes(2);
  });

  it('loads once while nothing changes', () => {
    const { rerender } = renderHook(() => useRangeView(rangeViews, 'andy', 'r', start.clone(), end.clone()));
    rerender();
    expect(mockDispatch).toHaveBeenCalledTimes(1);
  });
});
