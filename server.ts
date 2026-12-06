import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Session signing secret (in-memory random fallback if env var not provided)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Gemini SDK server-side clients
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

const getTtsAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// Persistent JSON store on disk (indexes accounts by userId, gmail, AND mobile)
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.resolve(DATA_DIR, 'zestora_store.json');

interface StoredUser {
  accountId: string;
  userId: string; // Starts with @ and contains _ (duplicates allowed!)
  gmail: string;
  mobile: string;
  displayName: string;
  bio: string;
  avatar: string;
  coverBanner: string;
  passwordHash: string;
  passwordSalt: string;
  isPrivate: boolean;
  appLockPin: string;
  biometricEnabled: boolean;
  followers: number;
  following: number;
  strikes: number;
  tipsEarned: number;
  highlights: Array<{ id: string; title: string; cover: string; items: string[] }>;
  pinnedIds: string[];
  settings: Record<string, boolean | string | number>;
  encryptedBackup?: string;
  createdAt: string;
}

interface StoredPost {
  id: string;
  accountId: string;
  authorHandle: string;
  authorName: string;
  authorAvatar: string;
  kind: 'post' | 'reel' | 'video' | 'story';
  title?: string;
  caption: string;
  hashtags: string[];
  mediaUrl: string;
  mediaType: 'image' | 'video';
  durationSec?: number;
  visibility: 'public' | 'private' | 'close_friends' | 'unlisted';
  category?: string;
  likes: number;
  likedBy: string[];
  comments: Array<{ id: string; authorHandle: string; text: string; createdAt: string }>;
  shares: number;
  tips: number;
  poll?: {
    question: string;
    options: Array<{ id: string; label: string; votes: number }>;
  };
  quiz?: {
    question: string;
    options: Array<{ id: string; label: string; isCorrect: boolean; votes: number }>;
  };
  musicTrack?: string;
  watermarkText?: string;
  invisibleWatermarkHash?: string;
  encryptedMediaPayload?: string;
  expiresAt?: string;
  createdAt: string;
}

interface StoredMessage {
  id: string;
  threadId: string;
  senderHandle: string;
  senderAccountId: string;
  text: string;
  isGhost: boolean;
  createdAt: string;
}

interface DbSchema {
  users: StoredUser[];
  posts: StoredPost[];
  messages: StoredMessage[];
  otps: Record<string, { code: string; expiresAt: number }>;
}

function hashSecret(secret: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, usedSalt, 64).toString('hex');
  return { hash: derived, salt: usedSalt };
}

function verifySecret(secret: string, expectedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(expectedHash, 'hex'));
}

function signToken(accountId: string): string {
  const payload = Buffer.from(JSON.stringify({ accountId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { accountId: string } | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed?.accountId) return null;
    return { accountId: String(parsed.accountId) };
  } catch {
    return null;
  }
}

function validateUserIdHandle(userId: string): { valid: boolean; reason?: string } {
  if (typeof userId !== 'string') return { valid: false, reason: 'Invalid format' };
  const trimmed = userId.trim();
  if (!trimmed.startsWith('@')) {
    return { valid: false, reason: 'User ID must start with @' };
  }
  if (trimmed.length < 4 || trimmed.length > 32) {
    return { valid: false, reason: 'User ID must be 4–32 characters' };
  }
  if (!trimmed.includes('_')) {
    return { valid: false, reason: 'User ID must include _ (underscore)' };
  }
  const body = trimmed.slice(1);
  if (!/^[a-zA-Z0-9_.-]+$/.test(body)) {
    return { valid: false, reason: 'Only letters, numbers, _, -, and . are allowed' };
  }
  return { valid: true };
}

function seedInitialDb(): DbSchema {
  const demoPass = hashSecret('zestora123');
  const now = Date.now();
  const demoUsers: StoredUser[] = [
    {
      accountId: 'acc_aarav_01',
      userId: '@aarav_films.01',
      gmail: 'aarav.films@gmail.com',
      mobile: '+919876543210',
      displayName: 'Aarav Mehta',
      bio: 'Filmmaker & mountain roadtripper. Shooting 4K Reels & long-form travel docs.',
      avatar: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
      coverBanner: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
      isPrivate: false,
      appLockPin: '1234',
      biometricEnabled: false,
      followers: 48200,
      following: 312,
      strikes: 24,
      tipsEarned: 1450,
      highlights: [
        { id: 'hl_1', title: 'Ladakh 26', cover: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg', items: ['post_1'] },
        { id: 'hl_2', title: 'Street Bites', cover: '/src/assets/images/feed_street_food_1796473872989.jpg', items: ['post_2'] },
      ],
      pinnedIds: ['post_1'],
      settings: {},
      createdAt: new Date(now - 86400000 * 14).toISOString(),
    },
    {
      accountId: 'acc_meera_02',
      userId: '@meera_beats-99',
      gmail: 'meera.beats@gmail.com',
      mobile: '+919811223344',
      displayName: 'Meera Kapoor',
      bio: 'Indie producer · Late night synth sessions · Coffee & choreography.',
      avatar: '/src/assets/images/avatar_creator_two_1796473874169.jpg',
      coverBanner: '/src/assets/images/feed_street_food_1796473872989.jpg',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
      isPrivate: false,
      appLockPin: '0000',
      biometricEnabled: false,
      followers: 91400,
      following: 184,
      strikes: 42,
      tipsEarned: 3820,
      highlights: [
        { id: 'hl_3', title: 'Studio Cuts', cover: '/src/assets/images/reel_neon_dance_1796473872837.jpg', items: ['reel_1'] },
      ],
      pinnedIds: ['reel_1'],
      settings: {},
      createdAt: new Date(now - 86400000 * 21).toISOString(),
    },
  ];

  const storyExpiry = new Date(now + 24 * 60 * 60 * 1000).toISOString();
  const demoPosts: StoredPost[] = [
    {
      id: 'story_1',
      accountId: 'acc_aarav_01',
      authorHandle: '@aarav_films.01',
      authorName: 'Aarav Mehta',
      authorAvatar: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
      kind: 'story',
      caption: '5:40 AM above the cloud line. Story Music Sync active.',
      hashtags: ['#himalayas', '#sunrise'],
      mediaUrl: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg',
      mediaType: 'image',
      visibility: 'public',
      likes: 812,
      likedBy: [],
      comments: [],
      shares: 19,
      tips: 40,
      musicTrack: 'Alpine Horizon (118 BPM)',
      poll: {
        question: 'Next route for the film crew?',
        options: [
          { id: 'o1', label: 'Spiti Valley Pass', votes: 148 },
          { id: 'o2', label: 'Zanskar Ridge', votes: 92 },
        ],
      },
      expiresAt: storyExpiry,
      createdAt: new Date(now - 3600000 * 2).toISOString(),
    },
    {
      id: 'story_2',
      accountId: 'acc_meera_02',
      authorHandle: '@meera_beats-99',
      authorName: 'Meera Kapoor',
      authorAvatar: '/src/assets/images/avatar_creator_two_1796473874169.jpg',
      kind: 'story',
      caption: 'Close Friends rehearsal sneak peek!',
      hashtags: ['#closefriends', '#choreography'],
      mediaUrl: '/src/assets/images/reel_neon_dance_1796473872837.jpg',
      mediaType: 'image',
      visibility: 'close_friends',
      likes: 540,
      likedBy: [],
      comments: [],
      shares: 8,
      tips: 25,
      musicTrack: 'Velvet Pulse (124 BPM)',
      quiz: {
        question: 'Guess the BPM of this track?',
        options: [
          { id: 'q1', label: '96 BPM', isCorrect: false, votes: 21 },
          { id: 'q2', label: '124 BPM', isCorrect: true, votes: 114 },
          { id: 'q3', label: '140 BPM', isCorrect: false, votes: 18 },
        ],
      },
      expiresAt: storyExpiry,
      createdAt: new Date(now - 3600000).toISOString(),
    },
    {
      id: 'post_1',
      accountId: 'acc_aarav_01',
      authorHandle: '@aarav_films.01',
      authorName: 'Aarav Mehta',
      authorAvatar: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
      kind: 'post',
      title: 'Golden Hour Switchbacks',
      caption: 'Left camp at 4 AM to catch first light across the ridge. Enhanced with 1-Tap AI contrast & protected with Invisible Watermark Lock.',
      hashtags: ['#travel', '#cinematography', '#mountains'],
      mediaUrl: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg',
      mediaType: 'image',
      visibility: 'public',
      category: 'Travel & Film',
      likes: 2490,
      likedBy: [],
      comments: [
        { id: 'c1', authorHandle: '@meera_beats-99', text: 'The mist layer in the valley looks unreal.', createdAt: new Date(now - 1800000).toISOString() },
      ],
      shares: 134,
      tips: 320,
      poll: {
        question: 'Should I release the raw 4K LUT preset?',
        options: [
          { id: 'p1', label: 'Yes, drop the LUT!', votes: 412 },
          { id: 'p2', label: 'Include BTS breakdown too', votes: 289 },
        ],
      },
      watermarkText: '@aarav_films.01',
      invisibleWatermarkHash: 'WM-88A4F2C1',
      createdAt: new Date(now - 3600000 * 4).toISOString(),
    },
    {
      id: 'post_2',
      accountId: 'acc_meera_02',
      authorHandle: '@meera_beats-99',
      authorName: 'Meera Kapoor',
      authorAvatar: '/src/assets/images/avatar_creator_two_1796473874169.jpg',
      kind: 'post',
      title: 'Midnight Spice Market Session',
      caption: 'Recording ambient street textures between food stalls before tonight’s live set.',
      hashtags: ['#streetfood', '#sounddesign', '#nightmarket'],
      mediaUrl: '/src/assets/images/feed_street_food_1796473872989.jpg',
      mediaType: 'image',
      visibility: 'public',
      category: 'Culture & Food',
      likes: 1840,
      likedBy: [],
      comments: [],
      shares: 67,
      tips: 190,
      quiz: {
        question: 'Which mic captures best sizzling market ambience?',
        options: [
          { id: 'qz1', label: 'Stereo XY Condenser', isCorrect: true, votes: 205 },
          { id: 'qz2', label: 'Dynamic Cardioid', isCorrect: false, votes: 64 },
        ],
      },
      createdAt: new Date(now - 3600000 * 7).toISOString(),
    },
    {
      id: 'reel_1',
      accountId: 'acc_meera_02',
      authorHandle: '@meera_beats-99',
      authorName: 'Meera Kapoor',
      authorAvatar: '/src/assets/images/avatar_creator_two_1796473874169.jpg',
      kind: 'reel',
      title: 'Warehouse Rhythm Cut',
      caption: 'Paused mid-take, swapped lenses, and synced the drop in Studio.',
      hashtags: ['#dance', '#reels', '#beats'],
      mediaUrl: '/src/assets/images/reel_neon_dance_1796473872837.jpg',
      mediaType: 'image',
      durationSec: 28,
      visibility: 'public',
      category: 'Dance & Music',
      likes: 14200,
      likedBy: [],
      comments: [
        { id: 'c2', authorHandle: '@aarav_films.01', text: 'Clean transition on the beat drop!', createdAt: new Date(now - 900000).toISOString() },
      ],
      shares: 890,
      tips: 750,
      musicTrack: 'Velvet Pulse (Original Cut)',
      createdAt: new Date(now - 3600000 * 9).toISOString(),
    },
    {
      id: 'reel_2',
      accountId: 'acc_aarav_01',
      authorHandle: '@aarav_films.01',
      authorName: 'Aarav Mehta',
      authorAvatar: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
      kind: 'reel',
      title: 'Morning Pour-Over & Microfoam',
      caption: '60fps slow pour before hitting the highway. Tap PiP to keep watching while browsing.',
      hashtags: ['#coffee', '#barista', '#morningroutine'],
      mediaUrl: '/src/assets/images/reel_latte_art_1796473873546.jpg',
      mediaType: 'image',
      durationSec: 19,
      visibility: 'public',
      category: 'Lifestyle',
      likes: 9320,
      likedBy: [],
      comments: [],
      shares: 420,
      tips: 210,
      musicTrack: 'Morning Lo-Fi Roast',
      createdAt: new Date(now - 3600000 * 12).toISOString(),
    },
    {
      id: 'video_1',
      accountId: 'acc_aarav_01',
      authorHandle: '@aarav_films.01',
      authorName: 'Aarav Mehta',
      authorAvatar: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
      kind: 'video',
      title: 'Across the High Passes: Full 4K Documentary Episode 04',
      caption: 'Full-length journey across 3 high mountain passes with chapters, 4K AI Upscaler support, and offline save enabled.',
      hashtags: ['#documentary', '#4kvideo', '#roadtrip'],
      mediaUrl: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg',
      mediaType: 'image',
      durationSec: 842,
      visibility: 'public',
      category: 'Film & Travel',
      likes: 6410,
      likedBy: [],
      comments: [
        { id: 'c3', authorHandle: '@meera_beats-99', text: 'Watched this in PiP while editing—soundscape is awesome.', createdAt: new Date(now - 2400000).toISOString() },
      ],
      shares: 512,
      tips: 640,
      createdAt: new Date(now - 3600000 * 18).toISOString(),
    },
  ];

  const demoMessages: StoredMessage[] = [
    {
      id: 'm1',
      threadId: 'squad_4',
      senderHandle: '@meera_beats-99',
      senderAccountId: 'acc_meera_02',
      text: 'Hey! Join the 4-friend Reel Watch Party room—new dance cut just dropped.',
      isGhost: false,
      createdAt: new Date(now - 600000).toISOString(),
    },
    {
      id: 'm2',
      threadId: 'squad_4',
      senderHandle: '@aarav_films.01',
      senderAccountId: 'acc_aarav_01',
      text: 'Jumping in right now! Also uploaded Episode 04 with 4K AI Upscaler.',
      isGhost: false,
      createdAt: new Date(now - 300000).toISOString(),
    },
  ];

  return { users: demoUsers, posts: demoPosts, messages: demoMessages, otps: {} };
}

function loadDb(): DbSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DB_FILE)) {
      const initial = seedInitialDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as DbSchema;
  } catch {
    return seedInitialDb();
  }
}

function saveDb(db: DbSchema) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (err) {
    console.error('DB write error:', err);
  }
}

let db: DbSchema = loadDb();

function sanitizeUser(u: StoredUser) {
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = u;
  return safe;
}

interface AuthedRequest extends Request {
  accountId?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!bearer) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const verified = verifyToken(bearer);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  req.accountId = verified.accountId;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Check @user_id format (duplicates are explicitly allowed per spec!)
  app.get('/api/auth/check-userid', (req, res) => {
    const userId = String(req.query.userId || '');
    const validation = validateUserIdHandle(userId);
    const duplicateCount = db.users.filter((u) => u.userId.toLowerCase() === userId.trim().toLowerCase()).length;
    res.json({
      available: validation.valid,
      valid: validation.valid,
      reason: validation.reason || null,
      duplicateCount,
      note: validation.valid
        ? duplicateCount > 0
          ? `Available (shared handle supported · ${duplicateCount} existing)`
          : 'Available'
        : validation.reason,
    });
  });

  // Request Email OTP (accepts gmail OR @user_id/mobile identifier)
  app.post('/api/auth/send-otp', (req, res) => {
    const rawGmail = String(req.body?.gmail || '').trim().toLowerCase();
    const rawIdentifier = String(req.body?.identifier || '').trim().toLowerCase();
    let targetGmail = rawGmail;

    if ((!targetGmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetGmail)) && rawIdentifier) {
      const matched = db.users.find(
        (u) =>
          u.userId.toLowerCase() === rawIdentifier ||
          u.gmail.toLowerCase() === rawIdentifier ||
          u.mobile.toLowerCase() === rawIdentifier
      );
      if (matched) targetGmail = matched.gmail.toLowerCase();
    }

    if (!targetGmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetGmail)) {
      res.status(400).json({ error: 'Enter a valid Gmail, @user_id, or mobile linked to your account' });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    db.otps[targetGmail] = { code, expiresAt: Date.now() + 10 * 60 * 1000 };
    saveDb(db);
    res.json({
      ok: true,
      gmail: targetGmail,
      message: `6-digit OTP sent to ${targetGmail}`,
      previewOtp: code,
    });
  });

  // Register (saves across User ID + Gmail + Mobile No!)
  app.post('/api/auth/register', (req, res) => {
    const userId = String(req.body?.userId || '').trim();
    const gmail = String(req.body?.gmail || '').trim().toLowerCase();
    const mobile = String(req.body?.mobile || '').trim();
    const displayName = String(req.body?.displayName || '').trim() || userId.slice(1);
    const password = String(req.body?.password || '');
    const otpCode = String(req.body?.otpCode || '').trim();
    const appLockPin = String(req.body?.appLockPin || '1234').slice(0, 6);

    const check = validateUserIdHandle(userId);
    if (!check.valid) {
      res.status(400).json({ error: check.reason });
      return;
    }
    if (!gmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gmail)) {
      res.status(400).json({ error: 'Valid Gmail is required so your data saves across all 3 identifiers' });
      return;
    }
    if (!mobile || mobile.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Valid Mobile Number is required' });
      return;
    }
    if (otpCode) {
      const otpEntry = db.otps[gmail];
      if (!otpEntry || otpEntry.expiresAt < Date.now() || otpEntry.code !== otpCode) {
        res.status(400).json({ error: 'Invalid or expired Email OTP' });
        return;
      }
      delete db.otps[gmail];
    } else if (password.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters (or verify with Email OTP)' });
      return;
    }

    const { hash, salt } = hashSecret(password || crypto.randomBytes(8).toString('hex'));
    const newUser: StoredUser = {
      accountId: `acc_${crypto.randomBytes(6).toString('hex')}`,
      userId,
      gmail,
      mobile,
      displayName,
      bio: 'Creator on Enjoy · Reels, Videos & Stories.',
      avatar: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
      coverBanner: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg',
      passwordHash: hash,
      passwordSalt: salt,
      isPrivate: false,
      appLockPin: /^\d{4,6}$/.test(appLockPin) ? appLockPin : '1234',
      biometricEnabled: false,
      followers: 1,
      following: 2,
      strikes: 1,
      tipsEarned: 0,
      highlights: [],
      pinnedIds: [],
      settings: {},
      createdAt: new Date().toISOString(),
    };

    db.users.unshift(newUser);
    saveDb(db);
    const token = signToken(newUser.accountId);
    res.json({ token, user: sanitizeUser(newUser), allAccounts: db.users.map(sanitizeUser) });
  });

  // Login (Two Options: Password OR Email OTP; lookup by @user_id, Gmail, OR Mobile!)
  app.post('/api/auth/login', (req, res) => {
    const identifier = String(req.body?.identifier || '').trim().toLowerCase();
    const mode = req.body?.mode === 'otp' ? 'otp' : 'password';
    const password = String(req.body?.password || '');
    const otpCode = String(req.body?.otpCode || '').trim();
    const accountIdHint = req.body?.accountId ? String(req.body.accountId) : null;

    let candidates = db.users.filter(
      (u) =>
        (accountIdHint && u.accountId === accountIdHint) ||
        u.userId.toLowerCase() === identifier ||
        u.gmail.toLowerCase() === identifier ||
        u.mobile.toLowerCase() === identifier
    );

    if (candidates.length === 0) {
      res.status(404).json({ error: 'No account found for that User ID, Gmail, or Mobile Number' });
      return;
    }

    let matchedUser: StoredUser | undefined;
    if (mode === 'otp') {
      const targetEmail = candidates[0].gmail.toLowerCase();
      const otpEntry = db.otps[targetEmail];
      if (!otpEntry || otpEntry.expiresAt < Date.now() || otpEntry.code !== otpCode) {
        res.status(401).json({ error: 'Invalid or expired Email OTP' });
        return;
      }
      delete db.otps[targetEmail];
      matchedUser = candidates[0];
    } else {
      matchedUser = candidates.find((u) => verifySecret(password, u.passwordHash, u.passwordSalt));
      if (!matchedUser) {
        res.status(401).json({ error: 'Incorrect password' });
        return;
      }
    }

    saveDb(db);
    const token = signToken(matchedUser.accountId);
    res.json({ token, user: sanitizeUser(matchedUser) });
  });

  // Demo quick-switch accounts list (public handles only, no PII secrets)
  app.get('/api/users/directory', (_req, res) => {
    const directory = db.users.map((u) => ({
      accountId: u.accountId,
      userId: u.userId,
      displayName: u.displayName,
      avatar: u.avatar,
      isPrivate: u.isPrivate,
      followers: u.followers,
      strikes: u.strikes,
    }));
    res.json({ users: directory });
  });

  // Get current authenticated user
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = db.users.find((u) => u.accountId === req.accountId);
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Update profile & 3-way saved data
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = db.users.find((u) => u.accountId === req.accountId);
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    const { displayName, bio, avatar, coverBanner, isPrivate, appLockPin, biometricEnabled, highlights, pinnedIds, settings, gmail, mobile, userId } = req.body || {};

    if (typeof userId === 'string' && userId.trim() !== user.userId) {
      const check = validateUserIdHandle(userId);
      if (!check.valid) {
        res.status(400).json({ error: check.reason });
        return;
      }
      user.userId = userId.trim();
    }
    if (typeof gmail === 'string' && gmail.includes('@')) user.gmail = gmail.trim().toLowerCase();
    if (typeof mobile === 'string' && mobile.trim().length >= 7) user.mobile = mobile.trim();
    if (typeof displayName === 'string') user.displayName = displayName.slice(0, 60);
    if (typeof bio === 'string') user.bio = bio.slice(0, 300);
    if (typeof avatar === 'string') user.avatar = avatar;
    if (typeof coverBanner === 'string') user.coverBanner = coverBanner;
    if (typeof isPrivate === 'boolean') user.isPrivate = isPrivate;
    if (typeof appLockPin === 'string' && /^\d{4,6}$/.test(appLockPin)) user.appLockPin = appLockPin;
    if (typeof biometricEnabled === 'boolean') user.biometricEnabled = biometricEnabled;
    if (Array.isArray(highlights)) user.highlights = highlights;
    if (Array.isArray(pinnedIds)) user.pinnedIds = pinnedIds;
    if (settings && typeof settings === 'object') {
      user.settings = { ...user.settings, ...settings };
    }

    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  // Change password for authenticated account
  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const user = db.users.find((u) => u.accountId === req.accountId);
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 4) {
      res.status(400).json({ error: 'New password must be at least 4 characters' });
      return;
    }
    if (currentPassword && !verifySecret(currentPassword, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }
    const { hash, salt } = hashSecret(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    saveDb(db);
    res.json({ ok: true });
  });

  // Cloud Backup sync (stores encrypted payload tied to User ID + Gmail + Mobile)
  app.post('/api/backup', requireAuth, (req: AuthedRequest, res) => {
    const user = db.users.find((u) => u.accountId === req.accountId);
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    const encryptedBackup = String(req.body?.encryptedBackup || '');
    user.encryptedBackup = encryptedBackup.slice(0, 500000);
    saveDb(db);
    res.json({
      ok: true,
      backedUpAt: new Date().toISOString(),
      syncedKeys: [user.userId, user.gmail, user.mobile],
    });
  });

  // Feed / Posts / Reels / Videos / Stories
  app.get('/api/posts', (req, res) => {
    const kind = req.query.kind ? String(req.query.kind) : null;
    const now = Date.now();
    const filtered = db.posts.filter((p) => {
      if (p.kind === 'story' && p.expiresAt && new Date(p.expiresAt).getTime() < now) {
        return false;
      }
      if (kind && p.kind !== kind) return false;
      return true;
    });
    res.json({ posts: filtered });
  });

  app.post('/api/posts', requireAuth, (req: AuthedRequest, res) => {
    const user = db.users.find((u) => u.accountId === req.accountId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const body = req.body || {};
    const kind = ['post', 'reel', 'video', 'story'].includes(body.kind) ? body.kind : 'post';
    const newPost: StoredPost = {
      id: `${kind}_${crypto.randomBytes(5).toString('hex')}`,
      accountId: user.accountId,
      authorHandle: user.userId,
      authorName: user.displayName,
      authorAvatar: user.avatar,
      kind,
      title: typeof body.title === 'string' ? body.title.slice(0, 120) : undefined,
      caption: String(body.caption || '').slice(0, 1000),
      hashtags: Array.isArray(body.hashtags) ? body.hashtags.slice(0, 15).map(String) : [],
      mediaUrl: String(body.mediaUrl || '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg'),
      mediaType: body.mediaType === 'video' ? 'video' : 'image',
      durationSec: typeof body.durationSec === 'number' ? body.durationSec : undefined,
      visibility: ['public', 'private', 'close_friends', 'unlisted'].includes(body.visibility) ? body.visibility : 'public',
      category: typeof body.category === 'string' ? body.category : 'General',
      likes: 0,
      likedBy: [],
      comments: [],
      shares: 0,
      tips: 0,
      poll: body.poll,
      quiz: body.quiz,
      musicTrack: typeof body.musicTrack === 'string' ? body.musicTrack : undefined,
      watermarkText: typeof body.watermarkText === 'string' ? body.watermarkText : user.userId,
      invisibleWatermarkHash: typeof body.invisibleWatermarkHash === 'string' ? body.invisibleWatermarkHash : `WM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      encryptedMediaPayload: typeof body.encryptedMediaPayload === 'string' ? body.encryptedMediaPayload.slice(0, 200000) : undefined,
      expiresAt: kind === 'story' ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };
    db.posts.unshift(newPost);
    saveDb(db);
    res.json({ post: newPost });
  });

  app.post('/api/posts/:id/like', requireAuth, (req: AuthedRequest, res) => {
    const post = db.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const idx = post.likedBy.indexOf(req.accountId!);
    if (idx === -1) {
      post.likedBy.push(req.accountId!);
      post.likes += 1;
    } else if (req.body?.forceLike !== true) {
      post.likedBy.splice(idx, 1);
      post.likes = Math.max(0, post.likes - 1);
    }
    saveDb(db);
    res.json({ post });
  });

  app.post('/api/posts/:id/comment', requireAuth, (req: AuthedRequest, res) => {
    const post = db.posts.find((p) => p.id === req.params.id);
    const user = db.users.find((u) => u.accountId === req.accountId);
    if (!post || !user) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const text = String(req.body?.text || '').trim().slice(0, 400);
    if (!text) {
      res.status(400).json({ error: 'Comment cannot be empty' });
      return;
    }
    post.comments.push({
      id: `cmt_${crypto.randomBytes(4).toString('hex')}`,
      authorHandle: user.userId,
      text,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    res.json({ post });
  });

  app.post('/api/posts/:id/vote', (req, res) => {
    const post = db.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const optionId = String(req.body?.optionId || '');
    if (post.poll) {
      const opt = post.poll.options.find((o) => o.id === optionId);
      if (opt) opt.votes += 1;
    }
    if (post.quiz) {
      const opt = post.quiz.options.find((o) => o.id === optionId);
      if (opt) opt.votes += 1;
    }
    saveDb(db);
    res.json({ post });
  });

  app.post('/api/posts/:id/tip', requireAuth, (req: AuthedRequest, res) => {
    const post = db.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const amount = Math.max(1, Math.min(5000, Number(req.body?.amount) || 50));
    post.tips += amount;
    const creator = db.users.find((u) => u.accountId === post.accountId);
    if (creator) creator.tipsEarned += amount;
    saveDb(db);
    res.json({ post, tipped: amount });
  });

  // Messages
  app.get('/api/messages', (req, res) => {
    const threadId = req.query.threadId ? String(req.query.threadId) : 'squad_4';
    const items = db.messages.filter((m) => m.threadId === threadId);
    res.json({ messages: items });
  });

  app.post('/api/messages', requireAuth, (req: AuthedRequest, res) => {
    const user = db.users.find((u) => u.accountId === req.accountId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    const threadId = String(req.body?.threadId || 'squad_4');
    const isGhost = Boolean(req.body?.isGhost);
    if (!text) {
      res.status(400).json({ error: 'Empty message' });
      return;
    }
    const msg: StoredMessage = {
      id: `msg_${crypto.randomBytes(5).toString('hex')}`,
      threadId,
      senderHandle: user.userId,
      senderAccountId: user.accountId,
      text,
      isGhost,
      createdAt: new Date().toISOString(),
    };
    db.messages.push(msg);
    saveDb(db);
    res.json({ message: msg });
  });

  // Instant Search across users, posts/reels/videos, hashtags
  app.get('/api/search', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      res.json({ users: [], posts: [] });
      return;
    }
    const matchedUsers = db.users
      .filter((u) => u.userId.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q))
      .map((u) => ({ accountId: u.accountId, userId: u.userId, displayName: u.displayName, avatar: u.avatar }));
    const matchedPosts = db.posts.filter(
      (p) =>
        p.caption.toLowerCase().includes(q) ||
        (p.title && p.title.toLowerCase().includes(q)) ||
        p.authorHandle.toLowerCase().includes(q) ||
        p.hashtags.some((h) => h.toLowerCase().includes(q))
    );
    res.json({ users: matchedUsers, posts: matchedPosts });
  });

  // =========================================================================
  // SERVER-SIDE GEMINI AI ROUTES (@google/genai)
  // =========================================================================

  app.post('/api/ai/caption', requireAuth, async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.' });
      return;
    }
    try {
      const topic = String(req.body?.topic || 'daily moment');
      const tone = String(req.body?.tone || 'engaging');
      const language = String(req.body?.language || 'English');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Write 3 punchy social media captions in ${language} with a ${tone} tone for: "${topic}". Return clean JSON.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              captions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      const data = JSON.parse(response.text || '{"captions":[]}');
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI caption generation failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/hashtags', requireAuth, async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    try {
      const topic = String(req.body?.topic || 'creative lifestyle');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate 12 trending, high-reach social media hashtags (each starting with #) for: "${topic}".`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      const data = JSON.parse(response.text || '{"hashtags":[]}');
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI hashtag generation failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/bio', requireAuth, async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    try {
      const keywords = String(req.body?.keywords || 'creator, travel, music');
      const style = String(req.body?.style || 'minimalist');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create 3 concise social profile bios (under 140 chars each) in a ${style} style based on: "${keywords}".`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bios: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      const data = JSON.parse(response.text || '{"bios":[]}');
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI bio generation failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/chat-summary', requireAuth, async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    try {
      const messages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-40) : [];
      const transcript = messages.map((m: { senderHandle?: string; text?: string }) => `${m.senderHandle}: ${m.text}`).join('\n');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Summarize this group chat thread into 3 concise bullet points and 1 action item:\n\n${transcript}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      const data = JSON.parse(response.text || '{"summary":"","bullets":[]}');
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI chat summary failed';
      res.status(500).json({ error: message });
    }
  });

  // AI Image & Avatar Maker using gemini-4-hydrogen structured vector-art spec -> clean SVG data URL
  app.post('/api/ai/generate-image', requireAuth, async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    try {
      const prompt = String(req.body?.prompt || 'serene sunrise mountain landscape');
      const mode = req.body?.mode === 'avatar' ? 'avatar' : 'artwork';
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Design a rich, artistic, layered SVG composition (viewBox="0 0 800 800") representing: "${prompt}" (mode: ${mode}). Return ONLY valid SVG elements inside <svg> (use linearGradient, radialGradient, smooth bezier paths, crisp geometric forms, atmospheric depth, no external URLs, no scripts).`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              palette: { type: Type.ARRAY, items: { type: Type.STRING } },
              svgMarkup: { type: Type.STRING, description: 'Complete valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">...</svg> string without script tags or event handlers' },
            },
          },
        },
      });
      const parsed = JSON.parse(response.text || '{}');
      let svg = String(parsed.svgMarkup || '');
      // Sanitize SVG to strip any script tags or on* handlers
      svg = svg.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '');
      if (!svg.includes('<svg')) {
        svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/><circle cx="400" cy="340" r="140" fill="#fde68a" opacity="0.85"/><path d="M0 620 Q220 480 440 600 T800 540 L800 800 L0 800 Z" fill="#0f172a" opacity="0.7"/></svg>`;
      }
      const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
      res.json({
        title: parsed.title || prompt,
        palette: parsed.palette || [],
        imageUrl: dataUrl,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI image generation failed';
      res.status(500).json({ error: message });
    }
  });

  // AI Voice Changer using gemini-3.8-flash-lite-tts (v1beta)
  app.post('/api/ai/voice-changer', requireAuth, async (req, res) => {
    const ttsAi = getTtsAiClient();
    if (!ttsAi) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    try {
      const text = String(req.body?.text || 'Welcome to Enjoy Studio!').slice(0, 400);
      const voiceName = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(req.body?.voiceName)
        ? req.body.voiceName
        : 'Kore';
      const style = String(req.body?.style || 'Energetic creator voiceover');

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(500).json({ error: 'No audio returned from Gemini TTS' });
        return;
      }
      res.json({ audioDataUrl: `data:audio/wav;base64,${base64Audio}` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI voice changer failed';
      res.status(500).json({ error: message });
    }
  });

  // Face / Profile Lie Detector & Mood Analyzer
  app.post('/api/ai/lie-detector', requireAuth, async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    try {
      const statement = String(req.body?.statement || 'I never scroll past midnight');
      const handle = String(req.body?.handle || '@creator_01');
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (typeof req.body?.imageBase64 === 'string' && req.body.imageBase64.startsWith('data:image/')) {
        const [meta, b64] = req.body.imageBase64.split(',');
        const mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/jpeg';
        if (b64) parts.push({ inlineData: { mimeType, data: b64 } });
      }
      parts.push({
        text: `Analyze this playful social challenge statement from ${handle}: "${statement}". Give a fun, lighthearted Lie Detector & Mood vibe assessment with truthConfidence (0-100), verdict ("Truthful Vibe" | "Playful Bluff" | "Poker Face"), detectedMood, and recommendedUiColor ("ocean" | "emerald" | "rose" | "amber" | "violet").`,
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              truthConfidence: { type: Type.INTEGER },
              verdict: { type: Type.STRING },
              detectedMood: { type: Type.STRING },
              recommendedUiColor: { type: Type.STRING },
              reasoning: { type: Type.STRING },
            },
          },
        },
      });
      const data = JSON.parse(response.text || '{}');
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lie detector analysis failed';
      res.status(500).json({ error: message });
    }
  });

  // Vite dev middleware or static dist
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // =========================================================================
  // REAL-TIME WEBSOCKET SERVER (4-Friend Reel Watch Party, Live Battles, Chat, Voice Room)
  // =========================================================================
  const wss = new WebSocketServer({ server, path: '/ws' });

  interface RoomParticipant {
    handle: string;
    avatar: string;
    muted?: boolean;
  }

  interface WatchPartyRoom {
    roomId: string;
    reelId: string;
    playing: boolean;
    participants: Map<WebSocket, RoomParticipant>;
    chat: Array<{ id: string; handle: string; text: string; time: string }>;
  }

  interface LiveBattleState {
    leftHandle: string;
    rightHandle: string;
    leftScore: number;
    rightScore: number;
    viewers: number;
    chat: Array<{ id: string; handle: string; text: string }>;
  }

  const watchRooms = new Map<string, WatchPartyRoom>();
  const battleState: LiveBattleState = {
    leftHandle: '@aarav_films.01',
    rightHandle: '@meera_beats-99',
    leftScore: 1240,
    rightScore: 1310,
    viewers: 1,
    chat: [
      { id: 'b1', handle: '@meera_beats-99', text: 'Tap your side to boost the battle meter!' },
    ],
  };
  const voiceParticipants = new Map<WebSocket, RoomParticipant>();

  function broadcastToRoom(room: WatchPartyRoom, payload: unknown) {
    const raw = JSON.stringify(payload);
    for (const client of room.participants.keys()) {
      if (client.readyState === WebSocket.OPEN) client.send(raw);
    }
  }

  function broadcastAll(payload: unknown) {
    const raw = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(raw);
    }
  }

  wss.on('connection', (ws) => {
    let joinedRoomId: string | null = null;

    ws.on('message', (rawMsg) => {
      try {
        const msg = JSON.parse(rawMsg.toString());
        if (msg.type === 'watch_party:join') {
          const roomId = String(msg.roomId || 'squad-room-1').slice(0, 32);
          let room = watchRooms.get(roomId);
          if (!room) {
            room = {
              roomId,
              reelId: String(msg.reelId || 'reel_1'),
              playing: true,
              participants: new Map(),
              chat: [],
            };
            watchRooms.set(roomId, room);
          }
          if (room.participants.size >= 4 && !room.participants.has(ws)) {
            ws.send(JSON.stringify({ type: 'watch_party:full', roomId }));
            return;
          }
          joinedRoomId = roomId;
          room.participants.set(ws, {
            handle: String(msg.handle || '@guest_01'),
            avatar: String(msg.avatar || '/src/assets/images/avatar_creator_one_1796473873366.jpg'),
          });
          broadcastToRoom(room, {
            type: 'watch_party:state',
            roomId,
            reelId: room.reelId,
            playing: room.playing,
            participants: Array.from(room.participants.values()),
            chat: room.chat.slice(-25),
          });
        } else if (msg.type === 'watch_party:sync' && joinedRoomId) {
          const room = watchRooms.get(joinedRoomId);
          if (!room) return;
          if (typeof msg.reelId === 'string') room.reelId = msg.reelId;
          if (typeof msg.playing === 'boolean') room.playing = msg.playing;
          if (typeof msg.chatText === 'string' && msg.chatText.trim()) {
            room.chat.push({
              id: crypto.randomBytes(3).toString('hex'),
              handle: String(msg.handle || '@friend_01'),
              text: msg.chatText.trim().slice(0, 200),
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            });
          }
          broadcastToRoom(room, {
            type: 'watch_party:state',
            roomId: room.roomId,
            reelId: room.reelId,
            playing: room.playing,
            reaction: msg.reaction || null,
            participants: Array.from(room.participants.values()),
            chat: room.chat.slice(-25),
          });
        } else if (msg.type === 'live_battle:join') {
          battleState.viewers = Math.max(1, wss.clients.size);
          ws.send(JSON.stringify({ type: 'live_battle:state', ...battleState }));
        } else if (msg.type === 'live_battle:tap') {
          if (msg.side === 'left') battleState.leftScore += Number(msg.points) || 10;
          if (msg.side === 'right') battleState.rightScore += Number(msg.points) || 10;
          if (typeof msg.chatText === 'string' && msg.chatText.trim()) {
            battleState.chat.push({
              id: crypto.randomBytes(3).toString('hex'),
              handle: String(msg.handle || '@viewer_01'),
              text: msg.chatText.trim().slice(0, 140),
            });
            battleState.chat = battleState.chat.slice(-20);
          }
          battleState.viewers = Math.max(1, wss.clients.size);
          broadcastAll({ type: 'live_battle:state', ...battleState });
        } else if (msg.type === 'voice_call:join') {
          voiceParticipants.set(ws, {
            handle: String(msg.handle || '@caller_01'),
            avatar: String(msg.avatar || '/src/assets/images/avatar_creator_one_1796473873366.jpg'),
            muted: Boolean(msg.muted),
          });
          broadcastAll({
            type: 'voice_call:state',
            participants: Array.from(voiceParticipants.values()),
          });
        } else if (msg.type === 'voice_call:toggle_mute') {
          const p = voiceParticipants.get(ws);
          if (p) {
            p.muted = !p.muted;
            broadcastAll({
              type: 'voice_call:state',
              participants: Array.from(voiceParticipants.values()),
            });
          }
        } else if (msg.type === 'voice_call:leave') {
          voiceParticipants.delete(ws);
          broadcastAll({
            type: 'voice_call:state',
            participants: Array.from(voiceParticipants.values()),
          });
        } else if (msg.type === 'chat:broadcast') {
          broadcastAll({
            type: 'chat:new_message',
            threadId: String(msg.threadId || 'squad_4'),
            message: msg.message,
          });
        }
      } catch {
        // Ignore malformed WS frame
      }
    });

    ws.on('close', () => {
      if (joinedRoomId) {
        const room = watchRooms.get(joinedRoomId);
        if (room) {
          room.participants.delete(ws);
          broadcastToRoom(room, {
            type: 'watch_party:state',
            roomId: room.roomId,
            reelId: room.reelId,
            playing: room.playing,
            participants: Array.from(room.participants.values()),
            chat: room.chat.slice(-25),
          });
        }
      }
      if (voiceParticipants.has(ws)) {
        voiceParticipants.delete(ws);
        broadcastAll({
          type: 'voice_call:state',
          participants: Array.from(voiceParticipants.values()),
        });
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Zestora server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
