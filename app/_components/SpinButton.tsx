import styles from './SpinButton.module.css';

export interface SpinButtonProps {
  mode: 'spin' | 'stop' | 'braking' | 'pouring';
  onClick?: () => void;
}

const LABELS = {
  spin: '回す',
  stop: '止める',
  braking: '停止中',
  pouring: 'ティーポットに一杯出しています…',
};

export function SpinButton({ mode, onClick }: SpinButtonProps) {
  const waiting = mode === 'braking' || mode === 'pouring';
  return (
    <button
      type="button"
      className={styles.button}
      data-testid="spin-button"
      onClick={onClick}
      disabled={waiting}
      aria-busy={waiting}
    >
      {LABELS[mode]}
    </button>
  );
}
