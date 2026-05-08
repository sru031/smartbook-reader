import * as pdfjsLib from 'pdfjs-dist';
import { readFile } from '@tauri-apps/plugin-fs';

export async function extractCover(filePath: string): Promise<string | null> {
  try {
    const data = await readFile(filePath);
    const doc = await pdfjsLib.getDocument({ data }).promise;
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 0.5 });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
    doc.destroy();
    return dataUrl;
  } catch {
    return null;
  }
}

export async function getDocumentInfo(filePath: string): Promise<{ title: string; author: string; totalPages: number }> {
  try {
    const data = await readFile(filePath);
    const doc = await pdfjsLib.getDocument({ data }).promise;
    const metadata = await doc.getMetadata();
    const info = metadata.info as Record<string, string> | null;
    const totalPages = doc.numPages;
    const title = info?.Title || '';
    const author = info?.Author || '';
    doc.destroy();
    return { title, author, totalPages };
  } catch {
    return { title: '', author: '', totalPages: 0 };
  }
}
