import { create } from 'zustand';
import type { Book, Tag, ViewMode, SortBy } from '../types';
import * as db from '../lib/db';
import { extractCover, getDocumentInfo } from '../lib/coverExtractor';

interface LibraryState {
  books: Book[];
  tags: Tag[];
  searchQuery: string;
  activeTagFilter: string | null;
  sortBy: SortBy;
  viewMode: ViewMode;
  isLoading: boolean;

  loadBooks: () => Promise<void>;
  loadTags: () => Promise<void>;
  addBook: (filePath: string) => Promise<void>;
  removeBook: (id: string) => Promise<void>;
  updateBook: (id: string, updates: Partial<Book>) => Promise<void>;
  setSearchQuery: (query: string) => void;
  setActiveTagFilter: (tagId: string | null) => void;
  setSortBy: (sort: SortBy) => void;
  setViewMode: (mode: ViewMode) => void;
  addTag: (name: string, color: string) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
  addBookTag: (bookId: string, tagId: string) => Promise<void>;
  removeBookTag: (bookId: string, tagId: string) => Promise<void>;
}

function generateId(): string {
  return crypto.randomUUID();
}

export const useLibraryStore = create<LibraryState>()((set, get) => ({
  books: [],
  tags: [],
  searchQuery: '',
  activeTagFilter: null,
  sortBy: 'last_read',
  viewMode: 'grid',
  isLoading: false,

  loadBooks: async () => {
    set({ isLoading: true });
    try {
      const allBooks = await db.getBooks();
      // Deduplicate by file_path, keeping the entry most recently read
      const seen = new Map<string, Book>();
      for (const book of allBooks) {
        const existing = seen.get(book.file_path);
        if (!existing || (book.last_read && (!existing.last_read || book.last_read > existing.last_read))) {
          seen.set(book.file_path, book);
        }
      }
      set({ books: Array.from(seen.values()), isLoading: false });
    } catch (err) {
      console.error('Failed to load books:', err);
      set({ isLoading: false });
    }
  },

  loadTags: async () => {
    const tags = await db.getTags();
    set({ tags });
  },

  addBook: async (filePath: string) => {
    const existing = get().books.find(b => b.file_path === filePath);
    if (existing) return;

    const fileName = filePath.split('/').pop()?.replace(/\.pdf$/i, '') || 'Untitled';

    // These have their own try/catch and return safe defaults
    const info = await getDocumentInfo(filePath);
    const cover = await extractCover(filePath);

    const book: Book = {
      id: generateId(),
      title: info.title || fileName,
      author: info.author,
      file_path: filePath,
      cover_base64: cover,
      total_pages: info.totalPages,
      current_page: 1,
      scroll_position: 0,
      summary: '',
      date_added: new Date().toISOString(),
      last_read: null,
      created_at: new Date().toISOString(),
    };

    try {
      await db.addBook(book);
    } catch (err) {
      console.error('Failed to save book to DB:', err);
      throw err;
    }
    set((state) => ({ books: [book, ...state.books] }));
  },

  removeBook: async (id: string) => {
    await db.deleteBook(id);
    set((state) => ({ books: state.books.filter(b => b.id !== id) }));
  },

  updateBook: async (id: string, updates: Partial<Book>) => {
    await db.updateBook(id, updates);
    set((state) => ({
      books: state.books.map(b => b.id === id ? { ...b, ...updates } : b),
    }));
  },

  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setActiveTagFilter: (tagId: string | null) => set({ activeTagFilter: tagId }),
  setSortBy: (sortBy: SortBy) => set({ sortBy }),
  setViewMode: (viewMode: ViewMode) => set({ viewMode }),

  addTag: async (name: string, color: string) => {
    const tag: Tag = { id: generateId(), name, color };
    await db.addTag(tag);
    set((state) => ({ tags: [...state.tags, tag] }));
  },

  deleteTag: async (id: string) => {
    await db.deleteTag(id);
    set((state) => ({ tags: state.tags.filter(t => t.id !== id) }));
  },

  addBookTag: async (bookId: string, tagId: string) => {
    await db.addBookTag(bookId, tagId);
  },

  removeBookTag: async (bookId: string, tagId: string) => {
    await db.removeBookTag(bookId, tagId);
  },
}));
