import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ChevronLeft, ChevronRight,
  ZoomIn, ZoomOut, Highlighter,
  PanelRight, Sun, Moon, Search, HelpCircle, Bookmark, MessageSquare,
} from 'lucide-react';
import { useReaderStore } from '../stores/readerStore';
import { useAnnotationStore } from '../stores/annotationStore';
import { useCommentStore } from '../stores/commentStore';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { getBook } from '../lib/db';
import { renderPage, getPageTextContent, getPageViewport } from '../lib/pdf';
import { HighlightLayer } from '../components/reader/HighlightLayer';
import { TextSelectionPopup } from '../components/reader/TextSelectionPopup';
import { SearchBar } from '../components/reader/SearchBar';
import { CommentPin } from '../components/reader/CommentPin';
import { CommentBubble } from '../components/reader/CommentBubble';
import { AnnotationsSidebar } from '../components/sidebar/AnnotationsSidebar';
import { ShortcutsHelp } from '../components/ShortcutsHelp';
import type { HighlightColor, PositionData } from '../types';
import styles from './Reader.module.css';

export function Reader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectionPopup, setSelectionPopup] = useState<{ x: number; y: number } | null>(null);
  const [selectedText, setSelectedText] = useState('');
  const [selectionRects, setSelectionRects] = useState<DOMRect[]>([]);

  const {
    currentBook, pdfDocument, currentPage, totalPages, scale,
    isHighlightMode, theme, isSidebarOpen, isShortcutsOpen, isSearchOpen, isCommentMode,
    openBook, closeBook, nextPage, prevPage,
    zoomIn, zoomOut, toggleHighlightMode, toggleTheme, toggleSidebar,
    toggleShortcuts, toggleSearch, toggleCommentMode, saveProgress, goToPage,
  } = useReaderStore();

  const { loadAnnotations, addHighlight, addBookmark, highlights } = useAnnotationStore();
  const { comments, loadComments, addComment, updateComment, deleteComment, clearComments } = useCommentStore();

  // Page jump local state
  const [isEditingPage, setIsEditingPage] = useState(false);
  const [pageInputValue, setPageInputValue] = useState('');

  // Comment state
  const [pendingComment, setPendingComment] = useState<{ relX: number; relY: number; screenX: number; screenY: number } | null>(null);
  const [activePinId, setActivePinId] = useState<{ id: string; screenX: number; screenY: number } | null>(null);

  useKeyboardShortcuts();

  // Load book
  useEffect(() => {
    if (!id) return;
    (async () => {
      const book = await getBook(id);
      if (book) {
        await openBook(book);
        await loadAnnotations(book.id);
        await loadComments(book.id);
      }
      setIsLoading(false);
    })();
    return () => { closeBook(); clearComments(); };
  }, [id]);

  // Render page
  useEffect(() => {
    if (!pdfDocument || !canvasRef.current) return;
    (async () => {
      const page = await pdfDocument.getPage(currentPage);
      await renderPage(page, canvasRef.current!, scale);

      // Render text layer
      if (textLayerRef.current) {
        textLayerRef.current.innerHTML = '';
        const textContent = await getPageTextContent(page);
        const viewport = getPageViewport(page, scale);

        for (const item of textContent.items) {
          if (!('str' in item)) continue;
          const tx = item.transform;
          const span = document.createElement('span');
          span.textContent = item.str;
          span.style.left = `${tx[4] * scale}px`;
          span.style.top = `${viewport.height - tx[5] * scale}px`;
          span.style.fontSize = `${tx[0] * scale}px`;
          span.style.fontFamily = item.fontName || 'sans-serif';
          textLayerRef.current.appendChild(span);
        }
      }
    })();
  }, [pdfDocument, currentPage, scale]);

  // Save progress on page change
  useEffect(() => {
    if (currentBook && currentPage > 0) {
      const timeout = setTimeout(() => saveProgress(), 500);
      return () => clearTimeout(timeout);
    }
  }, [currentPage, currentBook]);

  // Handle text selection
  const handleMouseUp = useCallback(() => {
    if (!isHighlightMode) {
      setSelectionPopup(null);
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setSelectionPopup(null);
      return;
    }

    const text = selection.toString().trim();
    if (!text) {
      setSelectionPopup(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const rects = Array.from(range.getClientRects());
    if (rects.length === 0) return;

    const lastRect = rects[rects.length - 1];
    setSelectedText(text);
    setSelectionRects(rects);
    setSelectionPopup({ x: lastRect.right, y: lastRect.bottom + 8 });
  }, [isHighlightMode]);

  const handlePageClick = useCallback((e: React.MouseEvent) => {
    if (!isCommentMode || !canvasRef.current) return;
    // Ignore clicks on existing pins/popups
    if ((e.target as HTMLElement).closest('[data-comment-pin]')) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    if (relX < 0 || relX > 1 || relY < 0 || relY > 1) return;
    setActivePinId(null);
    setPendingComment({ relX, relY, screenX: e.clientX, screenY: e.clientY });
  }, [isCommentMode]);

  const handleColorSelect = async (color: HighlightColor) => {
    if (!currentBook || !canvasRef.current) return;

    const canvasRect = canvasRef.current.getBoundingClientRect();
    const positionData: PositionData = {
      rects: selectionRects.map(r => ({
        x: (r.left - canvasRect.left) / scale,
        y: (r.top - canvasRect.top) / scale,
        width: r.width / scale,
        height: r.height / scale,
      })),
      pageWidth: canvasRef.current.width / scale,
      pageHeight: canvasRef.current.height / scale,
    };

    await addHighlight({
      book_id: currentBook.id,
      page_number: currentPage,
      color,
      text_content: selectedText,
      position_data: JSON.stringify(positionData),
      note: '',
    });

    window.getSelection()?.removeAllRanges();
    setSelectionPopup(null);
  };

  if (isLoading) {
    return <div className={styles.container}><div className={styles.loading}>Loading PDF...</div></div>;
  }

  if (!currentBook) {
    return <div className={styles.container}><div className={styles.loading}>Book not found</div></div>;
  }

  const pageHighlights = highlights.filter(h => h.page_number === currentPage);

  return (
    <div className={styles.container}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <button className={styles.backBtn} onClick={() => navigate('/')}>
          <ArrowLeft size={16} /> Library
        </button>
        <span className={styles.title}>{currentBook.title}</span>
        <div className={styles.spacer} />

        <div className={styles.navGroup}>
          <button className={styles.iconBtn} onClick={prevPage}><ChevronLeft size={18} /></button>
          {isEditingPage ? (
            <input
              className={styles.pageJumpInput}
              value={pageInputValue}
              autoFocus
              onChange={e => setPageInputValue(e.target.value)}
              onBlur={() => setIsEditingPage(false)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  const p = parseInt(pageInputValue);
                  if (!isNaN(p)) goToPage(p);
                  setIsEditingPage(false);
                }
                if (e.key === 'Escape') setIsEditingPage(false);
              }}
            />
          ) : (
            <span
              className={styles.pageInfo}
              onClick={() => { setPageInputValue(String(currentPage)); setIsEditingPage(true); }}
              title="Click to jump to page"
              style={{ cursor: 'pointer' }}
            >
              {currentPage} / {totalPages}
            </span>
          )}
          <button className={styles.iconBtn} onClick={nextPage}><ChevronRight size={18} /></button>
        </div>

        <button className={styles.iconBtn} onClick={zoomOut}><ZoomOut size={18} /></button>
        <span className={styles.zoomText}>{Math.round(scale * 100)}%</span>
        <button className={styles.iconBtn} onClick={zoomIn}><ZoomIn size={18} /></button>

        <button
          className={`${styles.iconBtn} ${isHighlightMode ? styles.active : ''}`}
          onClick={toggleHighlightMode}
          title="Highlight mode (H)"
        >
          <Highlighter size={18} />
        </button>

        <button
          className={styles.iconBtn}
          onClick={() => { if (currentBook) addBookmark(currentBook.id, currentPage); }}
          title="Bookmark page (B)"
        >
          <Bookmark size={18} />
        </button>

        <button
          className={`${styles.iconBtn} ${isSearchOpen ? styles.active : ''}`}
          onClick={toggleSearch}
          title="Search (Ctrl+F)"
        >
          <Search size={18} />
        </button>

        <button
          className={`${styles.iconBtn} ${isCommentMode ? styles.active : ''}`}
          onClick={toggleCommentMode}
          title="Comment mode (C)"
        >
          <MessageSquare size={18} />
        </button>

        <button className={styles.iconBtn} onClick={toggleTheme} title="Toggle theme">
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <button
          className={`${styles.iconBtn} ${isSidebarOpen ? styles.active : ''}`}
          onClick={toggleSidebar}
          title="Annotations (Esc)"
        >
          <PanelRight size={18} />
        </button>

        <button className={styles.iconBtn} onClick={toggleShortcuts} title="Shortcuts (?)">
          <HelpCircle size={18} />
        </button>
      </div>

      {/* Search bar */}
      {isSearchOpen && pdfDocument && (
        <SearchBar document={pdfDocument} onClose={toggleSearch} />
      )}

      {/* Main area */}
      <div className={styles.main}>
        <div className={styles.canvasArea}>
          <div className={styles.pageWrapper} onMouseUp={handleMouseUp} onClick={handlePageClick}
            style={{ cursor: isCommentMode ? 'crosshair' : isHighlightMode ? 'text' : undefined }}>
            <canvas ref={canvasRef} className={styles.canvas} />
            <div ref={textLayerRef} className={styles.textLayer} />
            <HighlightLayer highlights={pageHighlights} scale={scale} />
            {/* Comment pins for current page — rendered directly so pointer-events work */}
            {comments
              .filter(c => c.page_number === currentPage)
              .map((c, i) => {
                const pageW = canvasRef.current?.offsetWidth ?? 0;
                const pageH = canvasRef.current?.offsetHeight ?? 0;
                return (
                  <CommentPin
                    key={c.id}
                    index={i}
                    x={c.x * pageW}
                    y={c.y * pageH}
                    preview={c.text}
                    isActive={activePinId?.id === c.id}
                    onClick={() => {
                      const pinEl = canvasRef.current;
                      if (!pinEl) return;
                      const rect = pinEl.getBoundingClientRect();
                      setActivePinId({
                        id: c.id,
                        screenX: rect.left + c.x * rect.width,
                        screenY: rect.top + c.y * rect.height,
                      });
                      setPendingComment(null);
                    }}
                  />
                );
              })}
            {selectionPopup && (
              <TextSelectionPopup
                x={selectionPopup.x}
                y={selectionPopup.y}
                onColorSelect={handleColorSelect}
              />
            )}
          </div>
        </div>

        {isSidebarOpen && <AnnotationsSidebar />}
      </div>

      {/* Shortcuts help overlay */}
      {isShortcutsOpen && <ShortcutsHelp onClose={toggleShortcuts} />}

      {/* Comment bubble for new comment */}
      {pendingComment && (
        <CommentBubble
          mode="new"
          screenX={pendingComment.screenX}
          screenY={pendingComment.screenY}
          onSubmit={async (text) => {
            if (!currentBook) return;
            await addComment({
              book_id: currentBook.id,
              page_number: currentPage,
              x: pendingComment.relX,
              y: pendingComment.relY,
              text,
            });
            setPendingComment(null);
          }}
          onCancel={() => setPendingComment(null)}
        />
      )}

      {/* Comment bubble for existing comment */}
      {activePinId && (() => {
        const comment = comments.find(c => c.id === activePinId.id);
        const index = comments.filter(c => c.page_number === currentPage).findIndex(c => c.id === activePinId.id);
        if (!comment) return null;
        return (
          <CommentBubble
            mode="view"
            comment={comment}
            index={index}
            screenX={activePinId.screenX}
            screenY={activePinId.screenY}
            onClose={() => setActivePinId(null)}
            onDelete={async (cid) => { await deleteComment(cid); setActivePinId(null); }}
            onUpdate={updateComment}
          />
        );
      })()}
    </div>
  );
}
