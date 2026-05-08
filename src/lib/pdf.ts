import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { readFile } from '@tauri-apps/plugin-fs';

// Worker is initialized once in main.tsx
export type { PDFDocumentProxy, PDFPageProxy };

export interface TocItem {
  title: string;
  page: number;
  level: number;
  items: TocItem[];
}

async function resolveOutlineItem(doc: PDFDocumentProxy, item: any, level: number): Promise<TocItem> {
  let page = 1;
  try {
    let destArray = item.dest;
    if (typeof destArray === 'string') {
      destArray = await doc.getDestination(destArray);
    }
    if (Array.isArray(destArray) && destArray[0]) {
      const pageIndex = await doc.getPageIndex(destArray[0]);
      page = pageIndex + 1;
    }
  } catch {}
  const children: TocItem[] = [];
  if (item.items?.length > 0) {
    for (const child of item.items) {
      children.push(await resolveOutlineItem(doc, child, level + 1));
    }
  }
  return { title: item.title || 'Untitled', page, level, items: children };
}

export async function getDocumentOutline(doc: PDFDocumentProxy): Promise<TocItem[]> {
  try {
    const outline = await doc.getOutline();
    if (!outline) return [];
    const items: TocItem[] = [];
    for (const item of outline) {
      items.push(await resolveOutlineItem(doc, item, 0));
    }
    return items;
  } catch {
    return [];
  }
}

export async function loadDocument(filePath: string): Promise<PDFDocumentProxy> {
  const data = await readFile(filePath);
  const doc = await pdfjsLib.getDocument({ data }).promise;
  return doc;
}

export async function renderPage(
  page: PDFPageProxy,
  canvas: HTMLCanvasElement,
  scale: number
): Promise<void> {
  const viewport = page.getViewport({ scale });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
}

export async function getPageTextContent(page: PDFPageProxy) {
  return page.getTextContent();
}

export function getPageViewport(page: PDFPageProxy, scale: number) {
  return page.getViewport({ scale });
}
