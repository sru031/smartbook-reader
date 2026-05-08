import { watch } from '@tauri-apps/plugin-fs';
import { getSetting } from './db';

type ImportCallback = (filePath: string) => void;

let stopWatching: (() => void) | null = null;

export async function startFileWatcher(onNewPdf: ImportCallback): Promise<void> {
  const watchedFolder = await getSetting('watched_folder');
  if (!watchedFolder) return;

  await stopFileWatcher();

  const unwatch = await watch(watchedFolder, (event) => {
    if (typeof event === 'object' && event !== null) {
      const paths = 'paths' in event ? (event.paths as string[]) : [];
      for (const path of paths) {
        if (path.toLowerCase().endsWith('.pdf')) {
          onNewPdf(path);
        }
      }
    }
  }, { delayMs: 1000, recursive: false });

  stopWatching = () => {
    unwatch();
  };
}

export async function stopFileWatcher(): Promise<void> {
  if (stopWatching) {
    stopWatching();
    stopWatching = null;
  }
}
