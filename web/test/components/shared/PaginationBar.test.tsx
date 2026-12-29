/**
 * Unit tests for the PaginationBar component.
 * @author Andrew Jarombek
 * @since 12/29/2026
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import PaginationBar from '../../../src/components/shared/PaginationBar';

describe('PaginationBar', () => {
  it.each([1, 3, 4, 6, 7])('opens page %i from page 5', (page) => {
    const onChangePage = jest.fn();
    render(<PaginationBar page={5} totalPages={10} onChangePage={onChangePage} />);

    fireEvent.click(screen.getByText(`${page}`));

    expect(onChangePage.mock.calls).toEqual([[page]]);
  });

  it.each([
    [1, 1, '1'],
    [1, 2, '12'],
    [3, 3, '123'],
    [4, 4, '1234'],
    [5, 5, '1...345'],
  ])('shows the pages around page %i of %i', (page, totalPages, pages) => {
    const { container } = render(<PaginationBar page={page} totalPages={totalPages} onChangePage={jest.fn()} />);

    expect(container.textContent).toBe(pages);
  });
});
