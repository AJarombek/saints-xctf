/**
 * Component for a custom slider that stops at specific steps.
 * @author Andrew Jarombek
 * @since 8/29/2020
 */

import type { MouseEvent as ReactMouseEvent } from 'react';
import React, { useEffect, useRef, useState } from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import classNames from 'classnames';
import color from 'color';

interface Step {
  value: any;
  color: string;
}

interface Props {
  steps: Step[];
  value: number;
  onValueChange?: (value: number) => void;
}

const useStyles = createUseStyles<string, { stepCount: number; value: number }>(styles);

const StepSlider: React.FunctionComponent<Props> = ({ steps, value, onValueChange }) => {
  const sliderRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const classes = useStyles({
    stepCount: steps?.length ?? 0,
    value,
  });

  const handleChange = (e: ReactMouseEvent | MouseEvent): void => {
    const stepCount = steps?.length ?? 1;
    const x = e.pageX - sliderRef.current.offsetLeft;
    const stepLength = sliderRef.current.offsetWidth / stepCount;

    const offsetAdjustedX = Math.max(x - stepLength / 2, 0);
    onValueChange(Math.min(Math.round(offsetAdjustedX / stepLength), stepCount - 1));
  };

  // While the mouse is held down, follow it with the latest handleChange, whose onValueChange knows the current value.
  useEffect(() => {
    if (!dragging) return undefined;

    const stopDragging = (): void => setDragging(false);
    window.addEventListener('mousemove', handleChange);
    window.addEventListener('mouseup', stopDragging);

    return (): void => {
      window.removeEventListener('mousemove', handleChange);
      window.removeEventListener('mouseup', stopDragging);
    };
  });

  const onMouseDown = (e: ReactMouseEvent): void => {
    handleChange(e);
    setDragging(true);
  };

  return (
    <div
      className={classNames(classes.stepSlider, 'stepSlider')}
      data-cypress="stepSlider"
      onMouseDown={onMouseDown}
      ref={sliderRef}
    >
      <div className={classes.mainEdge}>
        <div className={classes.filledEdge} style={{ backgroundColor: color(steps[value].color).darken(0.25).hex() }} />
        <div className={classes.currentVertex}>
          <div className={classes.currentInnerVertex} style={{ backgroundColor: steps[value].color }} />
        </div>
      </div>
      {steps.map((step, index) => (
        <div className={index ? classes.step : classes.firstStep} key={index}>
          {!!index && <div className={classes.edge}> </div>}
          <div
            className={classes.vertex}
            style={{
              backgroundColor: index < value ? color(steps[value].color).darken(0.25).hex() : '#BBB',
            }}
          >
            <div
              className={classes.innerVertex}
              style={{ backgroundColor: index < value ? 'transparent' : steps[index].color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default StepSlider;
