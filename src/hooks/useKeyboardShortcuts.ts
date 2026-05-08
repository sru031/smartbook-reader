import { useEffect, useCallback } from 'react';
import { useReaderStore } from '../stores/readerStore';
import { useAnnotationStore } from '../stores/annotationStore';
import { exportMarkdown } from '../lib/exportMarkdown';
import { getHighlights, getBookmarks } from '../lib/db';

export function useKeyboardShortcuts() {
  const {
    currentBook,
    nextPage,
    prevPage,
    zoomIn,
    zoomOut,
    toggleHighlightMode,
    toggleSidebar,
    toggleShortcuts,
    toggleSearch,
    toggleCommentMode,
  } = useReaderStore();

  const { addBookmark } = useAnnotationStore();

  const handleExport = useCallback(async () => {
    if (!currentBook) return;
    const highlights = await getHighlights(currentBook.id);
    const bookmarks = await getBookmarks(currentBook.id);
    await exportMarkdown(currentBook, highlights, bookmarks);
  }, [currentBook]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault();
          nextPage();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          prevPage();
          break;
        case '=':
        case '+':
          e.preventDefault();
          zoomIn();
          break;
        case '-':
          e.preventDefault();
          zoomOut();
          break;
        case 'h':
        case 'H':
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            toggleHighlightMode();
          }
          break;
        case 'c':
        case 'C':
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            toggleCommentMode();
          }
          break;
        case 'b':
        case 'B':
          if (!e.metaKey && !e.ctrlKey && currentBook) {
            e.preventDefault();
            const page = useReaderStore.getState().currentPage;
            addBookmark(currentBook.id, page);
          }
          break;
        case 'e':
        case 'E':
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            handleExport();
          }
          break;
        case 'f':
        case 'F':
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            toggleSearch();
          }
          break;
        case '?':
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            toggleShortcuts();
          }
          break;
        case 'Escape':
          toggleSidebar();
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentBook, nextPage, prevPage, zoomIn, zoomOut, toggleHighlightMode, toggleSidebar, addBookmark, handleExport]);
}
