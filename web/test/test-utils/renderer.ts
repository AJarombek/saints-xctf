/**
 * Renders components for snapshot tests, and waits until React finished its updates.
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

import { ReactElement } from 'react';
import renderer, { act, ReactTestRenderer, TestRendererOptions } from 'react-test-renderer';

const create = (element: ReactElement, options?: TestRendererOptions): ReactTestRenderer => {
  let result: ReactTestRenderer;

  act(() => {
    result = renderer.create(element, options);
  });

  return result;
};

export default { create };
