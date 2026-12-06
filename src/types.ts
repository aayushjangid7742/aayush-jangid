export type AppTab = 'home' | 'reel' | 'create' | 'message' | 'profile';

export type MoodThemeId = 'ocean' | 'emerald' | 'rose' | 'amber' | 'violet' | 'ink';

export type DynamicIconId = 'prism' | 'lens' | 'orbit' | 'flame' | 'shield';

export type LanguageCode = 'en' | 'hi' | 'hinglish' | 'es' | 'ar' | 'fr';

export interface StoryHighlight {
  id: string;
  title: string;
  cover: string;
  items: string[];
}

export interface UserAccount {
  accountId: string;
  userId: string;
  gmail: string;
  mobile: string;
  displayName: string;
  bio: string;
  avatar: string;
  coverBanner: string;
  isPrivate: boolean;
  appLockPin: string;
  biometricEnabled: boolean;
  followers: number;
  following: number;
  strikes: number;
  tipsEarned: number;
  highlights: StoryHighlight[];
  pinnedIds: string[];
  settings: Record<string, boolean | string | number>;
  createdAt: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface QuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
  votes: number;
}

export interface PostComment {
  id: string;
  authorHandle: string;
  text: string;
  createdAt: string;
}

export interface SocialPost {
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
  comments: PostComment[];
  shares: number;
  tips: number;
  poll?: {
    question: string;
    options: PollOption[];
  };
  quiz?: {
    question: string;
    options: QuizOption[];
  };
  musicTrack?: string;
  watermarkText?: string;
  invisibleWatermarkHash?: string;
  encryptedMediaPayload?: string;
  expiresAt?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderHandle: string;
  senderAccountId: string;
  text: string;
  isGhost: boolean;
  createdAt: string;
}

export interface SettingDefinition {
  id: string;
  index: number;
  category: string;
  title: string;
  description: string;
  sourceBadge: string;
  type: 'toggle' | 'select' | 'slider';
  defaultValue: boolean | string | number;
  options?: string[];
  min?: number;
  max?: number;
}

export interface PiPMediaItem {
  id: string;
  title: string;
  authorHandle: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  kind: 'reel' | 'video';
}

export interface DirectoryUser {
  accountId: string;
  userId: string;
  displayName: string;
  avatar: string;
  isPrivate: boolean;
  followers: number;
  strikes: number;
}
