/**
 * Renders pages with a form, using the store and fake API of apiStore.ts, and fills in the form.
 * @author Andrew Jarombek
 * @since 12/28/2026
 */

import React, { ReactElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { getStore } from './apiStore';

const Location = () => <p data-testid="location">{useLocation().pathname}</p>;

export const renderPage = (page: ReactElement, url = '/start'): void => {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Provider store={getStore()}>
        {page}
        <Location />
      </Provider>
    </MemoryRouter>
  );
};

export const currentPath = (): string => screen.getByTestId('location').textContent;

export const enter = (placeholder: string, value: string): void => {
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
};

export const button = (name: string): HTMLButtonElement => screen.getByRole('button', { name });

export const click = (name: string): void => {
  fireEvent.click(button(name));
};

/**
 * Get the status that the icon next to an input shows.
 */
export const inputStatus = (placeholder: string): string => {
  const input = screen.getByPlaceholderText(placeholder).closest('.sxctf-image-input');
  return input.querySelector('.status').className.replace('status ', '');
};
