import { create } from 'zustand';
import type { PageComment } from '../types';
import * as db from '../lib/db';

interface CommentState {
  comments: PageComment[];
  loadComments: (bookId: string) => Promise<void>;
  addComment: (data: Omit<PageComment, 'id' | 'created_at'>) => Promise<PageComment>;
  updateComment: (id: string, text: string) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  clearComments: () => void;
}

export const useCommentStore = create<CommentState>()((set) => ({
  comments: [],

  loadComments: async (bookId: string) => {
    const comments = await db.getComments(bookId);
    set({ comments });
  },

  addComment: async (data) => {
    const comment: PageComment = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    await db.addComment(comment);
    set((state) => ({ comments: [...state.comments, comment] }));
    return comment;
  },

  updateComment: async (id, text) => {
    await db.updateComment(id, text);
    set((state) => ({
      comments: state.comments.map(c => c.id === id ? { ...c, text } : c),
    }));
  },

  deleteComment: async (id) => {
    await db.deleteComment(id);
    set((state) => ({ comments: state.comments.filter(c => c.id !== id) }));
  },

  clearComments: () => set({ comments: [] }),
}));
