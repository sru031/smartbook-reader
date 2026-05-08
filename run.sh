#!/usr/bin/env bash
set -e

# ── Rust / Cargo ─────────────────────────────────────────────────────────────
if ! command -v cargo &>/dev/null; then
  if [ -f "$HOME/.cargo/env" ]; then
    source "$HOME/.cargo/env"
  else
    echo "Rust not found. Installing via rustup..."
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
    source "$HOME/.cargo/env"
  fi
else
  # Ensure cargo is on PATH even when launched from outside a login shell
  [ -f "$HOME/.cargo/env" ] && source "$HOME/.cargo/env"
fi

# ── Node / npm ────────────────────────────────────────────────────────────────
if ! command -v npm &>/dev/null; then
  echo "npm not found. Please install Node.js (https://nodejs.org) and re-run."
  exit 1
fi

# ── Dependencies ──────────────────────────────────────────────────────────────
if [ ! -d node_modules ]; then
  echo "Installing Node dependencies..."
  npm install
fi

# ── Launch ────────────────────────────────────────────────────────────────────
echo "Starting SmartBook Reader..."
npm run tauri dev
