import { useState } from 'react';
import { Modal } from './Modal';
import styles from './DataGrid.module.css';

interface Props {
  message: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  returnFocusTo?: HTMLElement | null;
}

export function ConfirmDialog({ message, onConfirm, onCancel, returnFocusTo }: Props) {
  const [error, setError] = useState('');
  const confirm = async () => {
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  };
  return (
    <Modal title="Confirm delete" onClose={onCancel} returnFocusTo={returnFocusTo}>
      <p>{message}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.dialogActions}>
        <button type="button" onClick={onCancel}>Cancel</button>
        <button type="button" className={styles.primary} onClick={confirm}>Confirm</button>
      </div>
    </Modal>
  );
}
