# SmartBook Reader

A desktop PDF reader built with [Tauri 2](https://tauri.app), React 19, and TypeScript. Features a personal library, text highlights, bookmarks, annotations sidebar, and Markdown export — all stored locally in SQLite.

---

## Features

- **Library view** — grid/list view with cover thumbnails, reading progress, sorting and filtering
- **PDF reader** — paginated rendering via `pdfjs-dist` with smooth navigation
- **Highlights** — select text to highlight in five colours (yellow, green, blue, pink, orange)
- **Annotations sidebar** — browse, filter, and jump to all highlights and bookmarks
- **Bookmarks** — label any page for quick access
- **Export** — export all annotations for a book to Markdown
- **Folder watcher** — automatically imports PDFs dropped into a watched directory
- **Keyboard shortcuts** — arrow keys for page navigation, and more

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18 + | https://nodejs.org |
| Rust + Cargo | stable | https://rustup.rs |
| Tauri CLI | 2.x | bundled via `npm` |

> **macOS only:** Xcode Command Line Tools are required (`xcode-select --install`).

---

## Quick start

```bash
# 1. Clone the repository
git clone <repo-url>
cd smartbook-reader

# 2. Run the app (installs deps & launches in dev mode)
./run.sh
```

Or manually:

```bash
npm install
npm run tauri dev
```

The first run compiles the Rust backend — this takes a few minutes. Subsequent runs are fast.

---

## Available scripts

| Command | Description |
|---------|-------------|
| `./run.sh` | Install deps (if needed) and launch dev mode |
| `npm run dev` | Vite dev server only (no Tauri window) |
| `npm run tauri dev` | Full dev mode — Vite + Tauri window |
| `npm run build` | TypeScript check + Vite production build |
| `npm run tauri build` | Compile a distributable app bundle |

---

## Project structure

```
smartbook-reader/
├── src/                  # React frontend
│   ├── components/       # BookCard, LibraryToolbar, HighlightLayer, …
│   ├── routes/           # Library and Reader page components
│   ├── stores/           # Zustand stores (library, reader, annotations)
│   ├── hooks/            # useKeyboardShortcuts
│   ├── lib/              # PDF utils, SQLite DB layer, cover extractor, …
│   └── types/            # Shared TypeScript interfaces
└── src-tauri/            # Rust backend
    ├── src/main.rs       # Tauri entry point
    ├── Cargo.toml        # Rust dependencies
    └── tauri.conf.json   # Window config, permissions, bundle settings
```

---

## Recommended IDE setup

[VS Code](https://code.visualstudio.com/) with:
- [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode)
- [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
