import { useState, useCallback } from 'react';
import { Trash2 } from 'lucide-react';
import { useAnnotationStore } from '../../stores/annotationStore';
import { useReaderStore } from '../../stores/readerStore';
import { useLibraryStore } from '../../stores/libraryStore';
import { TocPanel } from '../reader/TocPanel';
import { HIGHLIGHT_COLORS } from '../../types';
import type { HighlightColor } from '../../types';
import styles from './AnnotationsSidebar.module.css';

type Tab = 'highlights' | 'bookmarks' | 'toc';

export function AnnotationsSidebar() {
  const [activeTab, setActiveTab] = useState<Tab>('highlights');
  const {
    highlights, bookmarks, activeColorFilter,
    deleteHighlight, updateHighlightNote, setColorFilter,
    deleteBookmark, updateBookmarkLabel,
  } = useAnnotationStore();
  const { currentBook, goToPage, toc } = useReaderStore();
  const { updateBook } = useLibraryStore();
  const [summary, setSummary] = useState(currentBook?.summary || '');

  const handleSummaryChange = useCallback((value: string) => {
    setSummary(value);
    if (currentBook) {
      const timeout = setTimeout(() => updateBook(currentBook.id, { summary: value }), 500);
      return () => clearTimeout(timeout);
    }
  }, [currentBook, updateBook]);

  const filteredHighlights = activeColorFilter
    ? highlights.filter(h => h.color === activeColorFilter)
    : highlights;

  return (
    <div className={styles.sidebar}>
      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'highlights' ? styles.active : ''}`}
          onClick={() => setActiveTab('highlights')}
        >
          Highlights ({highlights.length})
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'bookmarks' ? styles.active : ''}`}
          onClick={() => setActiveTab('bookmarks')}
        >
          Marks ({bookmarks.length})
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'toc' ? styles.active : ''}`}
          onClick={() => setActiveTab('toc')}
        >
          Contents
        </button>
      </div>

      <div className={styles.content}>
        {/* Summary */}
        <div className={styles.summarySection}>
          <div className={styles.summaryLabel}>Book Summary</div>
          <textarea
            className={styles.summaryTextarea}
            placeholder="Add a summary for this book..."
            value={summary}
            onChange={(e) => handleSummaryChange(e.target.value)}
          />
        </div>

        {activeTab === 'highlights' && (
          <>
            {/* Color filter */}
            <div className={styles.filterChips}>
              <button
                className={`${styles.chip} ${!activeColorFilter ? styles.active : ''}`}
                onClick={() => setColorFilter(null)}
              >
                All
              </button>
              {(Object.keys(HIGHLIGHT_COLORS) as HighlightColor[]).map(color => (
                <button
                  key={color}
                  className={`${styles.chip} ${activeColorFilter === color ? styles.active : ''}`}
                  onClick={() => setColorFilter(color)}
                  style={{ backgroundColor: activeColorFilter === color ? HIGHLIGHT_COLORS[color] : undefined }}
                >
                  {color}
                </button>
              ))}
            </div>

            {/* Highlights list */}
            {filteredHighlights.length === 0 ? (
              <p className={styles.empty}>No highlights yet</p>
            ) : (
              filteredHighlights.map(h => (
                <div key={h.id} className={styles.highlightItem}>
                  <div className={styles.highlightHeader}>
                    <span className={styles.pageBadge}>P. {h.page_number}</span>
                    <span
                      className={styles.colorDot}
                      style={{ backgroundColor: HIGHLIGHT_COLORS[h.color] }}
                    />
                    <button
                      className={styles.deleteBtn}
                      onClick={() => deleteHighlight(h.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p
                    className={styles.excerpt}
                    onClick={() => goToPage(h.page_number)}
                    style={{ cursor: 'pointer' }}
                  >
                    {h.text_content.length > 100
                      ? h.text_content.slice(0, 100) + '...'
                      : h.text_content}
                  </p>
                  <textarea
                    className={styles.noteInput}
                    placeholder="Add a note..."
                    defaultValue={h.note}
                    onBlur={(e) => updateHighlightNote(h.id, e.target.value)}
                  />
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'bookmarks' && (
          <>
            {bookmarks.length === 0 ? (
              <p className={styles.empty}>No bookmarks yet. Press B to bookmark the current page.</p>
            ) : (
              bookmarks.map(bm => (
                <div
                  key={bm.id}
                  className={styles.bookmarkItem}
                  onClick={() => goToPage(bm.page_number)}
                >
                  <span className={styles.pageBadge}>P. {bm.page_number}</span>
                  <input
                    className={styles.bookmarkLabelInput}
                    defaultValue={bm.label}
                    placeholder="Add label..."
                    onClick={(e) => e.stopPropagation()}
                    onBlur={(e) => updateBookmarkLabel(bm.id, e.target.value)}
                  />
                  <button
                    className={styles.deleteBtn}
                    onClick={(e) => { e.stopPropagation(); deleteBookmark(bm.id); }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </>
        )}
        {activeTab === 'toc' && <TocPanel items={toc} />}
      </div>
    </div>
  );
}
