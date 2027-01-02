/**
 * Component for the modal that asks users to confirm joining or leaving a group or team.
 * @author Andrew Jarombek
 * @since 1/2/2027
 */

import React from 'react';
import { createUseStyles } from 'react-jss';
import { AJButton, AJModal } from 'jarombek-react-components';
import styles from './styles';

interface Props {
  children: React.ReactNode;
  cypress: string;
  joining: boolean;
  onClose: () => void;
  onConfirm: () => void;
  show: boolean;
}

const useStyles = createUseStyles(styles);

const MembershipModal: React.FunctionComponent<Props> = ({ children, cypress, joining, onClose, onConfirm, show }) => {
  const classes = useStyles();

  if (!show) {
    return null;
  }

  return (
    <AJModal onClickBackground={onClose}>
      <div className={classes.body} data-cypress={cypress}>
        <div className={classes.title}>{children}</div>
        <div className={classes.buttons}>
          <AJButton type="text" onClick={onClose}>
            <p>CANCEL</p>
          </AJButton>
          <AJButton type="contained" onClick={onConfirm}>
            <p>{joining ? 'JOIN' : 'LEAVE'}</p>
          </AJButton>
        </div>
      </div>
    </AJModal>
  );
};

export default MembershipModal;
