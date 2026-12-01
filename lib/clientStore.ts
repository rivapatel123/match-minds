"use client";

export interface StoredIdentity {
  playerId: string;
  name: string;
}

function key(code: string) {
  return `match-minds:${code.toUpperCase()}`;
}

export function saveIdentity(code: string, identity: StoredIdentity) {
  try {
    localStorage.setItem(key(code), JSON.stringify(identity));
  } catch {
    // ignore (private browsing etc.)
  }
}

export function loadIdentity(code: string): StoredIdentity | null {
  try {
    const raw = localStorage.getItem(key(code));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
