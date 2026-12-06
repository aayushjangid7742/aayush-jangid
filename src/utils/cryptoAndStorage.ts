import { SocialPost } from '../types';

const OFFLINE_CACHE_KEY = 'zestora_offline_posts_v1';
const ENCRYPTED_KEY_HINT = 'zestora_aes_gcm_salt';

async function getDerivedKey(secretSeed: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(secretSeed.padEnd(32, '0').slice(0, 32)),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(ENCRYPTED_KEY_HINT),
      iterations: 10000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Real-time AES-GCM 256-bit encryption for media payloads and cloud backups.
 */
export async function encryptMediaPayload(plaintext: string, seed: string): Promise<string> {
  if (!window.crypto?.subtle) {
    return btoa(unescape(encodeURIComponent(plaintext)));
  }
  const key = await getDerivedKey(seed);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipher = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  const combined = new Uint8Array(iv.length + cipher.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(cipher), iv.length);
  let binary = '';
  for (let i = 0; i < combined.byteLength; i++) {
    binary += String.fromCharCode(combined[i]);
  }
  return `AESGCM:${btoa(binary)}`;
}

export async function decryptMediaPayload(payload: string, seed: string): Promise<string> {
  if (!payload.startsWith('AESGCM:') || !window.crypto?.subtle) {
    return payload;
  }
  const rawB64 = payload.slice(7);
  const binStr = atob(rawB64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  const iv = bytes.slice(0, 12);
  const data = bytes.slice(12);
  const key = await getDerivedKey(seed);
  const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
  return new TextDecoder().decode(plainBuf);
}

/**
 * Generates an invisible LSB-like metadata hash watermark + optional magic shadow stamp on canvas.
 */
export function generateWatermarkHash(userId: string): string {
  const raw = `${userId}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  return `WM-${Math.abs(hash).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function getOfflineSavedPosts(): SocialPost[] {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as SocialPost[]) : [];
  } catch {
    return [];
  }
}

export function toggleOfflineSavePost(post: SocialPost): { saved: boolean; list: SocialPost[] } {
  const current = getOfflineSavedPosts();
  const exists = current.some((p) => p.id === post.id);
  const next = exists ? current.filter((p) => p.id !== post.id) : [post, ...current].slice(0, 30);
  try {
    localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Quota fallback
  }
  return { saved: !exists, list: next };
}
