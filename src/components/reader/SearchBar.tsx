import { useState, useEffect, useCallback, useRef } from 'react';
import { X, ChevronUp, ChevronDown, Search } from 'lucide-react';
import type { PDFDocumentProxy } from '../../lib/pdf';
import { useReaderStore } from '../../stores/readerStore';
import styles from './SearchBar.module.css';

interface Props {
  document: PDFDocumentProxy;
  onClose: () => void;
}

export function SearchBar({ document, onClose }: Props) {
  const { goToPage } = useReaderStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<number[]>([]); // page numbers
  const [currentIdx, setCurrentIdx] = useState(0);
  const [status, setStatus] = useState<'idle' | 'searching' | 'done'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setStatus('idle'); return; }
    setStatus('searching');
    const found: number[] = [];
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map((item: any) => ('str' in item ? item.str : '')).join(' ');
      if (re.test(text)) found.push(i);
      re.lastIndex = 0;
    }
    setResults(found);
    setCurrentIdx(0);
    if (found.length > 0) goToPage(found[0]);
    setStatus('done');
  }, [document, goToPage]);

  useEffect(() => {
    const t = setTimeout(() => search(query), 500);
    return () => clearTimeout(t);
  }, [query, search]);

  const navigate = (dir: 1 | -1) => {
    if (results.length === 0) return;
    const next = (currentIdx + dir + results.length) % results.length;
    setCurrentIdx(next);
    goToPage(results[next]);
  };

  const statusText = (() => {
    if (status === 'searching') return 'Searching…';
    if (status === 'done' && results.length === 0) return 'No results';
    if (status === 'done') return `${currentIdx + 1} / ${results.length} pages`;
    return '';
  })();

  return (
    <div className={styles.bar}>
      <Search size={14} className={styles.icon} />
      <input
        ref={inputRef}
        className={styles.input}
        placeholder="Search in document…"
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') onClose();
          if (e.key === 'Enter') navigate(e.shiftKey ? -1 : 1);
        }}
      />
      {statusText && <span className={styles.count}>{statusText}</span>}
      <button className={styles.navBtn} onClick={() => navigate(-1)} disabled={results.length === 0} title="Previous (Shift+Enter)">
        <ChevronUp size={14} />
      </button>
      <button className={styles.navBtn} onClick={() => navigate(1)} disabled={results.length === 0} title="Next (Enter)">
        <ChevronDown size={14} />
      </button>
      <button className={styles.closeBtn} onClick={onClose} title="Close (Esc)">
        <X size={14} />
      </button>
    </div>
  );
}
