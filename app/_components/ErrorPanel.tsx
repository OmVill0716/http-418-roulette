import styles from './ErrorPanel.module.css';

export interface ErrorPanelProps {
  message: string;
  /** Technical detail for debugging; shown in small text. */
  detail?: string;
  onRetry?: () => void;
}

export function ErrorPanel({ message, detail, onRetry }: ErrorPanelProps) {
  return (
    <section className={styles.panel} role="alert" data-testid="error">
      <p className={styles.message}>{message}</p>
      {detail ? (
        <p className={styles.detail} data-testid="error-detail">
          {detail}
        </p>
      ) : null}
      <button type="button" className={styles.retry} onClick={onRetry} data-testid="retry-button">
        もう一度試す
      </button>
    </section>
  );
}
