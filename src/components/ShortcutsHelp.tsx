import { X } from 'lucide-react';
import styles from './ShortcutsHelp.module.css';

const SHORTCUTS = [
  { key: '← / →', desc: 'Previous / next page' },
  { key: '+ / -', desc: 'Zoom in / out' },
  { key: 'H', desc: 'Toggle highlight mode' },
  { key: 'C', desc: 'Toggle comment mode' },
  { key: 'B', desc: 'Bookmark current page' },
  { key: 'Ctrl+F', desc: 'Search in document' },
  { key: 'Ctrl+E', desc: 'Export annotations to Markdown' },
  { key: 'Esc', desc: 'Toggle annotations sidebar' },
  { key: '?', desc: 'Show this help' },
];

export function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>Keyboard Shortcuts</span>
          <button className={styles.close} onClick={onClose}><X size={16} /></button>
        </div>
        <div className={styles.list}>
          {SHORTCUTS.map(s => (
            <div key={s.key} className={styles.row}>
              <kbd className={styles.kbd}>{s.key}</kbd>
              <span className={styles.desc}>{s.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
