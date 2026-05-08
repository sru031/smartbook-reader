import { useEffect, useMemo } from 'react';
import { BookOpen } from 'lucide-react';
import { readDir } from '@tauri-apps/plugin-fs';
import { useLibraryStore } from '../stores/libraryStore';
import { LibraryToolbar } from '../components/library/LibraryToolbar';
import { BookCard } from '../components/library/BookCard';
import { startFileWatcher } from '../lib/fileWatcher';
import styles from './Library.module.css';

const PDF_FOLDER = '/Users/skona/Desktop/smartbook-reader/pdf';

export function Library() {
  const { books, viewMode, searchQuery, sortBy, isLoading, loadBooks, addBook } = useLibraryStore();

  useEffect(() => {
    const init = async () => {
      await loadBooks();
      // Auto-import any PDFs in the pdf folder
      try {
        const entries = await readDir(PDF_FOLDER);
        for (const entry of entries) {
          if (entry.name?.toLowerCase().endsWith('.pdf')) {
            try {
              await addBook(`${PDF_FOLDER}/${entry.name}`);
            } catch (err) {
              console.error('Failed to import', entry.name, err);
            }
          }
        }
      } catch (err) {
        console.warn('Could not read pdf folder:', err);
      }
      startFileWatcher((filePath) => addBook(filePath));
    };
    init();
  }, [loadBooks, addBook]);

  const filteredBooks = useMemo(() => {
    let result = [...books];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
      );
    }

    switch (sortBy) {
      case 'title':
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'date_added':
        result.sort((a, b) => new Date(b.date_added).getTime() - new Date(a.date_added).getTime());
        break;
      case 'last_read':
        result.sort((a, b) => {
          if (!a.last_read) return 1;
          if (!b.last_read) return -1;
          return new Date(b.last_read).getTime() - new Date(a.last_read).getTime();
        });
        break;
      case 'progress':
        result.sort((a, b) => {
          const pa = a.total_pages > 0 ? a.current_page / a.total_pages : 0;
          const pb = b.total_pages > 0 ? b.current_page / b.total_pages : 0;
          return pb - pa;
        });
        break;
    }

    return result;
  }, [books, searchQuery, sortBy]);

  if (isLoading) {
    return <div className={styles.container}><div className={styles.empty}>Loading...</div></div>;
  }

  return (
    <div className={styles.container}>
      <LibraryToolbar />
      {filteredBooks.length === 0 ? (
        <div className={styles.empty}>
          <BookOpen size={64} className={styles.emptyIcon} />
          <p className={styles.emptyText}>No books yet</p>
          <p className={styles.emptyHint}>Import a PDF or set a watch folder to get started</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className={styles.grid}>
          {filteredBooks.map(book => (
            <BookCard key={book.id} book={book} viewMode="grid" />
          ))}
        </div>
      ) : (
        <div className={styles.list}>
          {filteredBooks.map(book => (
            <BookCard key={book.id} book={book} viewMode="list" />
          ))}
        </div>
      )}
    </div>
  );
}
