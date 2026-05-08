export interface Book {
  id: string;
  title: string;
  author: string;
  file_path: string;
  cover_base64: string | null;
  total_pages: number;
  current_page: number;
  scroll_position: number;
  summary: string;
  date_added: string;
  last_read: string | null;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface BookTag {
  book_id: string;
  tag_id: string;
}

export interface Highlight {
  id: string;
  book_id: string;
  page_number: number;
  color: HighlightColor;
  text_content: string;
  position_data: string; // JSON string of PositionData
  note: string;
  created_at: string;
}

export interface PositionData {
  rects: Rect[];
  pageWidth: number;
  pageHeight: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Bookmark {
  id: string;
  book_id: string;
  page_number: number;
  label: string;
  created_at: string;
}

export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'orange';

export const HIGHLIGHT_COLORS: Record<HighlightColor, string> = {
  yellow: '#FDE047',
  green: '#86EFAC',
  blue: '#93C5FD',
  pink: '#F9A8D4',
  orange: '#FDBA74',
};

export type ViewMode = 'grid' | 'list';

export type SortBy = 'last_read' | 'title' | 'date_added' | 'progress';

export interface AppSettings {
  watched_folder: string | null;
  theme: 'light' | 'dark';
  view_mode: ViewMode;
}

export interface PageComment {
  id: string;
  book_id: string;
  page_number: number;
  x: number; // 0–1 relative to page width
  y: number; // 0–1 relative to page height
  text: string;
  created_at: string;
}
