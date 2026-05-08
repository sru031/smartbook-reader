import { create } from 'zustand';
import type { PDFDocumentProxy, TocItem } from '../lib/pdf';
import { loadDocument, getDocumentOutline } from '../lib/pdf';
import * as db from '../lib/db';
import type { Book } from '../types';

interface ReaderState {
  currentBook: Book | null;
  pdfDocument: PDFDocumentProxy | null;
  currentPage: number;
  totalPages: number;
  scale: number;
  isHighlightMode: boolean;
  theme: 'light' | 'dark';
  isSidebarOpen: boolean;
  toc: TocItem[];
  isShortcutsOpen: boolean;
  isSearchOpen: boolean;
  isCommentMode: boolean;

  openBook: (book: Book) => Promise<void>;
  closeBook: () => void;
  goToPage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  setScale: (scale: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  toggleHighlightMode: () => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  toggleShortcuts: () => void;
  toggleSearch: () => void;
  toggleCommentMode: () => void;
  saveProgress: () => Promise<void>;
}

const ZOOM_STEPS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

export const useReaderStore = create<ReaderState>()((set, get) => ({
  currentBook: null,
  pdfDocument: null,
  currentPage: 1,
  totalPages: 0,
  scale: 1.0,
  isHighlightMode: false,
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
  isSidebarOpen: false,
  toc: [],
  isShortcutsOpen: false,
  isSearchOpen: false,
  isCommentMode: false,

  openBook: async (book: Book) => {
    const doc = await loadDocument(book.file_path);
    const toc = await getDocumentOutline(doc);
    set({
      currentBook: book,
      pdfDocument: doc,
      currentPage: book.current_page || 1,
      totalPages: doc.numPages,
      toc,
    });
  },

  closeBook: () => {
    const { pdfDocument } = get();
    if (pdfDocument) pdfDocument.destroy();
    set({
      currentBook: null,
      pdfDocument: null,
      currentPage: 1,
      totalPages: 0,
      isHighlightMode: false,
      toc: [],
      isSearchOpen: false,
    });
  },

  goToPage: (page: number) => {
    const { totalPages } = get();
    const clamped = Math.max(1, Math.min(page, totalPages));
    set({ currentPage: clamped });
  },

  nextPage: () => {
    const { currentPage, totalPages } = get();
    if (currentPage < totalPages) set({ currentPage: currentPage + 1 });
  },

  prevPage: () => {
    const { currentPage } = get();
    if (currentPage > 1) set({ currentPage: currentPage - 1 });
  },

  setScale: (scale: number) => set({ scale }),

  zoomIn: () => {
    const { scale } = get();
    const next = ZOOM_STEPS.find(s => s > scale);
    if (next) set({ scale: next });
  },

  zoomOut: () => {
    const { scale } = get();
    const prev = [...ZOOM_STEPS].reverse().find(s => s < scale);
    if (prev) set({ scale: prev });
  },

  toggleHighlightMode: () => set((s) => ({ isHighlightMode: !s.isHighlightMode })),

  toggleTheme: () => {
    const newTheme = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
    set({ theme: newTheme });
  },

  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),

  toggleShortcuts: () => set((s) => ({ isShortcutsOpen: !s.isShortcutsOpen })),

  toggleSearch: () => set((s) => ({ isSearchOpen: !s.isSearchOpen })),

  toggleCommentMode: () => set((s) => ({ isCommentMode: !s.isCommentMode, isHighlightMode: false })),

  saveProgress: async () => {
    const { currentBook, currentPage } = get();
    if (currentBook) {
      await db.updateProgress(currentBook.id, currentPage, 0);
    }
  },
}));
