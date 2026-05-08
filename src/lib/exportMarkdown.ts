import { save } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import type { Book, Highlight, Bookmark } from '../types';

export function generateMarkdown(book: Book, highlights: Highlight[], bookmarks: Bookmark[]): string {
  const lines: string[] = [];

  lines.push(`# ${book.title}`);
  if (book.author) lines.push(`**Author:** ${book.author}`);
  if (book.summary) {
    lines.push('');
    lines.push(`**Summary:** ${book.summary}`);
  }
  lines.push('');

  if (highlights.length > 0) {
    lines.push('## Highlights');
    lines.push('');

    let currentPage = -1;
    for (const h of highlights) {
      if (h.page_number !== currentPage) {
        currentPage = h.page_number;
        lines.push(`### Page ${currentPage}`);
        lines.push('');
      }
      lines.push(`> ${h.text_content}`);
      if (h.note) {
        lines.push('');
        lines.push(`**Note:** ${h.note}`);
      }
      lines.push('');
      lines.push('---');
      lines.push('');
    }
  }

  if (bookmarks.length > 0) {
    lines.push('## Bookmarks');
    lines.push('');
    for (const bm of bookmarks) {
      const label = bm.label || 'Untitled';
      lines.push(`- Page ${bm.page_number}: ${label}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export async function exportMarkdown(book: Book, highlights: Highlight[], bookmarks: Bookmark[]): Promise<boolean> {
  const content = generateMarkdown(book, highlights, bookmarks);
  const filename = `${book.title.replace(/[^a-zA-Z0-9]/g, '_')}_notes.md`;

  const filePath = await save({
    defaultPath: filename,
    filters: [{ name: 'Markdown', extensions: ['md'] }],
  });

  if (!filePath) return false;

  await writeTextFile(filePath, content);
  return true;
}
