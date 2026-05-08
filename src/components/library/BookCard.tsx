import { BookOpen, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import type { Book } from '../../types';
import { useLibraryStore } from '../../stores/libraryStore';
import styles from './BookCard.module.css';

interface Props {
  book: Book;
  viewMode: 'grid' | 'list';
}

export function BookCard({ book, viewMode }: Props) {
  const navigate = useNavigate();
  const { removeBook } = useLibraryStore();
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const progress = book.total_pages > 0 ? Math.round((book.current_page / book.total_pages) * 100) : 0;

  const handleClick = () => navigate(`/reader/${book.id}`);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [contextMenu]);

  if (viewMode === 'list') {
    return (
      <div className={styles.listItem} onClick={handleClick} onContextMenu={handleContextMenu}>
        {book.cover_base64 ? (
          <img src={book.cover_base64} alt={book.title} className={styles.listCover} />
        ) : (
          <div className={styles.listCover} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BookOpen size={20} color="var(--text-muted)" />
          </div>
        )}
        <div className={styles.listInfo}>
          <div className={styles.title}>{book.title}</div>
          <div className={styles.author}>{book.author || 'Unknown Author'}</div>
        </div>
        <div className={styles.listProgress}>{progress}%</div>
        {contextMenu && (
          <div className={styles.contextMenu} style={{ top: contextMenu.y, left: contextMenu.x }} onClick={e => e.stopPropagation()}>
            <button className={styles.contextItem} onClick={() => { navigate(`/reader/${book.id}`); setContextMenu(null); }}>Open</button>
            <button className={`${styles.contextItem} ${styles.danger}`} onClick={() => removeBook(book.id)}><Trash2 size={13} /> Delete</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={styles.card} onClick={handleClick} onContextMenu={handleContextMenu}>
      <div className={styles.cover}>
        {book.cover_base64 ? (
          <img src={book.cover_base64} alt={book.title} className={styles.coverImg} />
        ) : (
          <div className={styles.placeholderInner}>
            <BookOpen size={40} />
            <span className={styles.placeholderTitle}>{book.title}</span>
          </div>
        )}
      </div>
      <div className={styles.info}>
        <div className={styles.title}>{book.title}</div>
        <div className={styles.author}>{book.author || 'Unknown Author'}</div>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>
      </div>
      {contextMenu && (
        <div className={styles.contextMenu} style={{ top: contextMenu.y, left: contextMenu.x }} onClick={e => e.stopPropagation()}>
          <button className={styles.contextItem} onClick={() => { navigate(`/reader/${book.id}`); setContextMenu(null); }}>Open</button>
          <button className={`${styles.contextItem} ${styles.danger}`} onClick={() => removeBook(book.id)}><Trash2 size={13} /> Delete</button>
        </div>
      )}
    </div>
  );
}
