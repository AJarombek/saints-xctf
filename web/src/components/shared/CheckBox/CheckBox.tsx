/**
 * Component which creates a custom check box.
 * @author Andrew Jarombek
 * @since 1/20/2021
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import styles from './styles';
import type { Argument } from 'classnames';
import classNames from 'classnames';

interface Props {
  id?: string;
  checked: boolean;
  onChange: (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => void;
  className?: Argument;
}

const useStyles = createUseStyles(styles);

const CheckBox: React.FunctionComponent<Props> = ({ id, checked, onChange, className }) => {
  const classes = useStyles();

  return (
    <div className={classNames(classes.checkBox, className)} onClick={onChange}>
      <input type="checkbox" id={id} className={classes.input} checked={checked} />
      <span>{checked && <p>&#x4e;</p>}</span>
    </div>
  );
};

export default CheckBox;
