/**
 * Unit tests for the FilterButtons component.
 * @author Andrew Jarombek
 * @since 12/29/2026
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import FilterButtons from '../../../src/components/shared/FilterButtons';

const filters = { run: true, bike: false, swim: false, other: true };

describe('FilterButtons', () => {
  it.each([
    ['Run', { ...filters, run: false }],
    ['Bike', { ...filters, bike: true }],
    ['Swim', { ...filters, swim: true }],
    ['Other', { ...filters, other: false }],
  ])('switches only the %s filter', (label, expected) => {
    const setSelectedFilters = jest.fn();
    render(<FilterButtons selectedFilters={filters} setSelectedFilters={setSelectedFilters} />);

    fireEvent.click(screen.getByText(label));

    expect(setSelectedFilters.mock.calls).toEqual([[expected]]);
  });
});
