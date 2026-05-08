import { Grid, List, Sun, Moon } from 'lucide-react';
import { useState } from 'react';
import { useLibraryStore } from '../../stores/libraryStore';
import styles from './LibraryToolbar.module.css';
import type { SortBy } from '../../types';

export function LibraryToolbar() {
  const { searchQuery, setSearchQuery, viewMode, setViewMode, sortBy, setSortBy } = useLibraryStore();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  const toggleTheme = () => {
    const dark = !isDark;
    setIsDark(dark);
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  };

  return (
    <div className={styles.toolbar}>
      <input
        type="text"
        placeholder="Search books..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className={styles.searchInput}
      />

      <div className={styles.actions}>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          className={styles.sortSelect}
        >
          <option value="last_read">Last Read</option>
          <option value="title">Title</option>
          <option value="date_added">Date Added</option>
          <option value="progress">Progress</option>
        </select>

        <button
          className={`${styles.iconBtn} ${viewMode === 'grid' ? styles.active : ''}`}
          onClick={() => setViewMode('grid')}
          title="Grid view"
        >
          <Grid size={18} />
        </button>
        <button
          className={`${styles.iconBtn} ${viewMode === 'list' ? styles.active : ''}`}
          onClick={() => setViewMode('list')}
          title="List view"
        >
          <List size={18} />
        </button>

        <button className={styles.iconBtn} onClick={toggleTheme} title="Toggle theme">
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>


      </div>
    </div>
  );
}
