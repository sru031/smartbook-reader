import styles from './CommentPin.module.css';

interface Props {
  index: number;
  x: number; // pixels from left of pageWrapper
  y: number; // pixels from top of pageWrapper
  preview: string;
  isActive: boolean;
  onClick: () => void;
}

export function CommentPin({ index, x, y, preview, isActive, onClick }: Props) {
  return (
    <div
      className={`${styles.wrap} ${isActive ? styles.active : ''}`}
      style={{ left: x, top: y }}
      data-comment-pin="true"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      title={preview}
    >
      <div className={styles.pin}>{index + 1}</div>
      <div className={styles.caret} />
    </div>
  );
}
