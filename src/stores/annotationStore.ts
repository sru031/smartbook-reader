import { create } from 'zustand';
import type { Highlight, Bookmark, HighlightColor } from '../types';
import * as db from '../lib/db';

interface AnnotationState {
  highlights: Highlight[];
  bookmarks: Bookmark[];
  activeColorFilter: HighlightColor | null;

  loadAnnotations: (bookId: string) => Promise<void>;
  addHighlight: (highlight: Omit<Highlight, 'id' | 'created_at'>) => Promise<void>;
  deleteHighlight: (id: string) => Promise<void>;
  updateHighlightNote: (id: string, note: string) => Promise<void>;
  updateHighlightColor: (id: string, color: HighlightColor) => Promise<void>;
  addBookmark: (bookId: string, pageNumber: number, label?: string) => Promise<void>;
  deleteBookmark: (id: string) => Promise<void>;
  updateBookmarkLabel: (id: string, label: string) => Promise<void>;
  setColorFilter: (color: HighlightColor | null) => void;
  clearAnnotations: () => void;
}

export const useAnnotationStore = create<AnnotationState>()((set, get) => ({
  highlights: [],
  bookmarks: [],
  activeColorFilter: null,

  loadAnnotations: async (bookId: string) => {
    const [highlights, bookmarks] = await Promise.all([
      db.getHighlights(bookId),
      db.getBookmarks(bookId),
    ]);
    set({ highlights, bookmarks });
  },

  addHighlight: async (data) => {
    const highlight: Highlight = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    await db.addHighlight(highlight);
    set((state) => ({ highlights: [...state.highlights, highlight] }));
  },

  deleteHighlight: async (id: string) => {
    await db.deleteHighlight(id);
    set((state) => ({ highlights: state.highlights.filter(h => h.id !== id) }));
  },

  updateHighlightNote: async (id: string, note: string) => {
    await db.updateHighlight(id, { note });
    set((state) => ({
      highlights: state.highlights.map(h => h.id === id ? { ...h, note } : h),
    }));
  },

  updateHighlightColor: async (id: string, color: HighlightColor) => {
    await db.updateHighlight(id, { color });
    set((state) => ({
      highlights: state.highlights.map(h => h.id === id ? { ...h, color } : h),
    }));
  },

  addBookmark: async (bookId: string, pageNumber: number, label?: string) => {
    const existing = get().bookmarks.find(
      b => b.book_id === bookId && b.page_number === pageNumber
    );
    if (existing) return;

    const bookmark: Bookmark = {
      id: crypto.randomUUID(),
      book_id: bookId,
      page_number: pageNumber,
      label: label || '',
      created_at: new Date().toISOString(),
    };
    await db.addBookmark(bookmark);
    set((state) => ({ bookmarks: [...state.bookmarks, bookmark] }));
  },

  deleteBookmark: async (id: string) => {
    await db.deleteBookmark(id);
    set((state) => ({ bookmarks: state.bookmarks.filter(b => b.id !== id) }));
  },

  updateBookmarkLabel: async (id: string, label: string) => {
    await db.updateBookmark(id, label);
    set((state) => ({
      bookmarks: state.bookmarks.map(b => b.id === id ? { ...b, label } : b),
    }));
  },

  setColorFilter: (color: HighlightColor | null) => set({ activeColorFilter: color }),

  clearAnnotations: () => set({ highlights: [], bookmarks: [], activeColorFilter: null }),
}));
