import Database from '@tauri-apps/plugin-sql';
import type { Book, Highlight, Bookmark, Tag, AppSettings, PageComment } from '../types';

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load('sqlite:smartbook.db');
    await runMigrations(db);
  }
  return db;
}

async function runMigrations(database: Database): Promise<void> {
  await database.execute(`
    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT DEFAULT '',
      file_path TEXT NOT NULL,
      cover_base64 TEXT,
      total_pages INTEGER DEFAULT 0,
      current_page INTEGER DEFAULT 1,
      scroll_position REAL DEFAULT 0,
      summary TEXT DEFAULT '',
      date_added TEXT NOT NULL,
      last_read TEXT,
      created_at TEXT NOT NULL
    )
  `);

  // Incremental column migrations for existing databases
  const columnMigrations: [string, string][] = [
    ['cover_base64',   'ALTER TABLE books ADD COLUMN cover_base64 TEXT'],
    ['scroll_position','ALTER TABLE books ADD COLUMN scroll_position REAL DEFAULT 0'],
    ['summary',        'ALTER TABLE books ADD COLUMN summary TEXT DEFAULT ""'],
    ['last_read',      'ALTER TABLE books ADD COLUMN last_read TEXT'],
  ];
  const existingCols = await database.select<{ name: string }[]>(
    `PRAGMA table_info(books)`
  );
  const colNames = new Set(existingCols.map(c => c.name));
  for (const [col, sql] of columnMigrations) {
    if (!colNames.has(col)) {
      await database.execute(sql);
    }
  }

  await database.execute(`
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL
    )
  `);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS book_tags (
      book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
      tag_id TEXT REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (book_id, tag_id)
    )
  `);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS highlights (
      id TEXT PRIMARY KEY,
      book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
      page_number INTEGER NOT NULL,
      color TEXT NOT NULL,
      text_content TEXT NOT NULL,
      position_data TEXT NOT NULL,
      note TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
      page_number INTEGER NOT NULL,
      label TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
      page_number INTEGER NOT NULL,
      x REAL NOT NULL,
      y REAL NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);
}

// --- Books ---

export async function getBooks(): Promise<Book[]> {
  const database = await getDb();
  return database.select<Book[]>('SELECT * FROM books ORDER BY date_added DESC');
}

export async function getBook(id: string): Promise<Book | null> {
  const database = await getDb();
  const results = await database.select<Book[]>('SELECT * FROM books WHERE id = ?', [id]);
  return results[0] || null;
}

export async function addBook(book: Book): Promise<void> {
  const database = await getDb();
  await database.execute(
    `INSERT INTO books (id, title, author, file_path, cover_base64, total_pages, current_page, scroll_position, summary, date_added, last_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [book.id, book.title, book.author, book.file_path, book.cover_base64, book.total_pages, book.current_page, book.scroll_position, book.summary, book.date_added, book.last_read, book.created_at]
  );
}

export async function updateBook(id: string, updates: Partial<Book>): Promise<void> {
  const database = await getDb();
  const fields = Object.keys(updates);
  const values = Object.values(updates);
  const setClause = fields.map(f => `${f} = ?`).join(', ');
  await database.execute(`UPDATE books SET ${setClause} WHERE id = ?`, [...values, id]);
}

export async function deleteBook(id: string): Promise<void> {
  const database = await getDb();
  await database.execute('DELETE FROM books WHERE id = ?', [id]);
}

export async function updateProgress(id: string, currentPage: number, scrollPosition: number): Promise<void> {
  const database = await getDb();
  const now = new Date().toISOString();
  await database.execute(
    'UPDATE books SET current_page = ?, scroll_position = ?, last_read = ? WHERE id = ?',
    [currentPage, scrollPosition, now, id]
  );
}

// --- Highlights ---

export async function getHighlights(bookId: string): Promise<Highlight[]> {
  const database = await getDb();
  return database.select<Highlight[]>(
    'SELECT * FROM highlights WHERE book_id = ? ORDER BY page_number, created_at',
    [bookId]
  );
}

export async function addHighlight(highlight: Highlight): Promise<void> {
  const database = await getDb();
  await database.execute(
    `INSERT INTO highlights (id, book_id, page_number, color, text_content, position_data, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [highlight.id, highlight.book_id, highlight.page_number, highlight.color, highlight.text_content, highlight.position_data, highlight.note, highlight.created_at]
  );
}

export async function updateHighlight(id: string, updates: Partial<Highlight>): Promise<void> {
  const database = await getDb();
  const fields = Object.keys(updates);
  const values = Object.values(updates);
  const setClause = fields.map(f => `${f} = ?`).join(', ');
  await database.execute(`UPDATE highlights SET ${setClause} WHERE id = ?`, [...values, id]);
}

export async function deleteHighlight(id: string): Promise<void> {
  const database = await getDb();
  await database.execute('DELETE FROM highlights WHERE id = ?', [id]);
}

// --- Bookmarks ---

export async function getBookmarks(bookId: string): Promise<Bookmark[]> {
  const database = await getDb();
  return database.select<Bookmark[]>(
    'SELECT * FROM bookmarks WHERE book_id = ? ORDER BY page_number',
    [bookId]
  );
}

export async function addBookmark(bookmark: Bookmark): Promise<void> {
  const database = await getDb();
  await database.execute(
    `INSERT INTO bookmarks (id, book_id, page_number, label, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [bookmark.id, bookmark.book_id, bookmark.page_number, bookmark.label, bookmark.created_at]
  );
}

export async function updateBookmark(id: string, label: string): Promise<void> {
  const database = await getDb();
  await database.execute('UPDATE bookmarks SET label = ? WHERE id = ?', [label, id]);
}

export async function deleteBookmark(id: string): Promise<void> {
  const database = await getDb();
  await database.execute('DELETE FROM bookmarks WHERE id = ?', [id]);
}

// --- Tags ---

export async function getTags(): Promise<Tag[]> {
  const database = await getDb();
  return database.select<Tag[]>('SELECT * FROM tags ORDER BY name');
}

export async function addTag(tag: Tag): Promise<void> {
  const database = await getDb();
  await database.execute('INSERT INTO tags (id, name, color) VALUES (?, ?, ?)', [tag.id, tag.name, tag.color]);
}

export async function deleteTag(id: string): Promise<void> {
  const database = await getDb();
  await database.execute('DELETE FROM tags WHERE id = ?', [id]);
}

export async function addBookTag(bookId: string, tagId: string): Promise<void> {
  const database = await getDb();
  await database.execute('INSERT OR IGNORE INTO book_tags (book_id, tag_id) VALUES (?, ?)', [bookId, tagId]);
}

export async function removeBookTag(bookId: string, tagId: string): Promise<void> {
  const database = await getDb();
  await database.execute('DELETE FROM book_tags WHERE book_id = ? AND tag_id = ?', [bookId, tagId]);
}

export async function getBookTags(bookId: string): Promise<Tag[]> {
  const database = await getDb();
  return database.select<Tag[]>(
    'SELECT t.* FROM tags t JOIN book_tags bt ON t.id = bt.tag_id WHERE bt.book_id = ?',
    [bookId]
  );
}

// --- Settings ---

export async function getSetting(key: string): Promise<string | null> {
  const database = await getDb();
  const results = await database.select<{ value: string }[]>('SELECT value FROM settings WHERE key = ?', [key]);
  return results[0]?.value || null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDb();
  await database.execute(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}

export async function getAppSettings(): Promise<AppSettings> {
  const watchedFolder = await getSetting('watched_folder');
  const theme = (await getSetting('theme')) as 'light' | 'dark' || 'light';
  const viewMode = (await getSetting('view_mode')) as 'grid' | 'list' || 'grid';
  return { watched_folder: watchedFolder, theme, view_mode: viewMode };
}

// --- Search ---

export async function searchAll(query: string): Promise<{
  books: Book[];
  highlights: Highlight[];
  bookmarks: Bookmark[];
}> {
  const database = await getDb();
  const pattern = `%${query}%`;
  const books = await database.select<Book[]>(
    'SELECT * FROM books WHERE title LIKE ? OR author LIKE ?',
    [pattern, pattern]
  );
  const highlights = await database.select<Highlight[]>(
    'SELECT * FROM highlights WHERE text_content LIKE ? OR note LIKE ?',
    [pattern, pattern]
  );
  const bookmarks = await database.select<Bookmark[]>(
    'SELECT * FROM bookmarks WHERE label LIKE ?',
    [pattern]
  );
  return { books, highlights, bookmarks };
}

// --- Comments ---

export async function getComments(bookId: string): Promise<PageComment[]> {
  const database = await getDb();
  return database.select<PageComment[]>(
    'SELECT * FROM comments WHERE book_id = ? ORDER BY created_at',
    [bookId]
  );
}

export async function addComment(comment: PageComment): Promise<void> {
  const database = await getDb();
  await database.execute(
    `INSERT INTO comments (id, book_id, page_number, x, y, text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [comment.id, comment.book_id, comment.page_number, comment.x, comment.y, comment.text, comment.created_at]
  );
}

export async function updateComment(id: string, text: string): Promise<void> {
  const database = await getDb();
  await database.execute('UPDATE comments SET text = ? WHERE id = ?', [text, id]);
}

export async function deleteComment(id: string): Promise<void> {
  const database = await getDb();
  await database.execute('DELETE FROM comments WHERE id = ?', [id]);
}
