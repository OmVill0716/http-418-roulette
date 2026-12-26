import type { Outcome } from '../../lib/brew';
import styles from './ResultPanel.module.css';

export interface ResultPanelProps {
  outcome: Outcome;
  /** The status read from the actual HTTP response. */
  httpStatus: number;
}

export function ResultPanel({ outcome, httpStatus }: ResultPanelProps) {
  return (
    <section
      className={styles.panel}
      data-testid="result"
      data-result={outcome.result}
      data-status={httpStatus}
      role="status"
      aria-live="polite"
    >
      <p className={styles.status} style={{ borderColor: outcome.color }}>
        <span className={styles.code} data-testid="result-status">
          HTTP {httpStatus}
        </span>{' '}
        <span className={styles.reason}>{outcome.statusText}</span>
      </p>
      <img
        className={styles.image}
        src={outcome.image}
        alt={outcome.imageAlt}
        width={768}
        height={768}
        data-testid="result-image"
      />
      <p className={styles.message} data-testid="result-message">
        {outcome.message}
      </p>
      <p className={styles.mood}>
        X-Teapot-Mood: <code>{outcome.mood}</code>
      </p>
    </section>
  );
}
