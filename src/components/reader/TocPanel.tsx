import { useState } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import type { TocItem } from '../../lib/pdf';
import { useReaderStore } from '../../stores/readerStore';
import styles from './TocPanel.module.css';

function TocEntry({ item, depth = 0 }: { item: TocItem; depth?: number }) {
  const { goToPage, currentPage } = useReaderStore();
  const [expanded, setExpanded] = useState(depth < 1);
  const isActive = currentPage === item.page;
  const hasChildren = item.items.length > 0;

  return (
    <div>
      <div
        className={`${styles.entry} ${isActive ? styles.active : ''}`}
        style={{ paddingLeft: `${10 + depth * 14}px` }}
      >
        {hasChildren ? (
          <button className={styles.expandBtn} onClick={() => setExpanded(e => !e)}>
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        ) : (
          <span className={styles.indent} />
        )}
        <button
          className={styles.titleBtn}
          onClick={() => goToPage(item.page)}
          title={`Jump to page ${item.page}`}
        >
          <span className={styles.title}>{item.title}</span>
          <span className={styles.page}>{item.page}</span>
        </button>
      </div>
      {hasChildren && expanded && item.items.map((child, i) => (
        <TocEntry key={i} item={child} depth={depth + 1} />
      ))}
    </div>
  );
}

export function TocPanel({ items }: { items: TocItem[] }) {
  if (items.length === 0) {
    return <p className={styles.empty}>No table of contents found in this document.</p>;
  }
  return (
    <div className={styles.panel}>
      {items.map((item, i) => (
        <TocEntry key={i} item={item} />
      ))}
    </div>
  );
}
