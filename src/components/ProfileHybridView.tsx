import { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  CloudUpload,
  Coins,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { DirectoryUser, MoodThemeId, PiPMediaItem, SocialPost, UserAccount } from '../types';

interface ProfileHybridViewProps {
  currentUser: UserAccount;
  viewedCreator?: DirectoryUser | null;
  token: string;
  posts: SocialPost[];
  offlinePosts: SocialPost[];
  onBackFromCreator?: () => void;
  onUpdateProfile: (patch: Partial<UserAccount>) => Promise<void>;
  onChangeMoodColor: (mood: MoodThemeId) => void;
  onSyncCloudBackup: () => Promise<void>;
  onOpenCreate: () => void;
  onOpenPiP: (item: PiPMediaItem) => void;
  onTip: (postId: string, amount: number) => void;
}

export function ProfileHybridView({
  currentUser,
  viewedCreator,
  token,
  posts,
  offlinePosts,
  onBackFromCreator,
  onUpdateProfile,
  onChangeMoodColor,
  onSyncCloudBackup,
  onOpenCreate,
  onOpenPiP,
  onTip,
}: ProfileHybridViewProps) {
  const isOwnProfile = !viewedCreator || viewedCreator.accountId === currentUser.accountId;

  const profileId = isOwnProfile ? currentUser.accountId : viewedCreator.accountId;
  const displayName = isOwnProfile ? currentUser.displayName : viewedCreator.displayName;
  const userHandle = isOwnProfile ? currentUser.userId : viewedCreator.userId;
  const avatar = isOwnProfile ? currentUser.avatar : viewedCreator.avatar;
  const followers = isOwnProfile ? currentUser.followers : viewedCreator.followers;
  const isPrivate = isOwnProfile ? currentUser.isPrivate : viewedCreator.isPrivate;
  const coverBanner = isOwnProfile
    ? currentUser.coverBanner
    : posts.find((p) => p.accountId === profileId)?.mediaUrl || '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg';
  const bio = isOwnProfile
    ? currentUser.bio
    : 'Creator on Enjoy · Videos, Reels & Community Posts.';

  const [ytTab, setYtTab] = useState<'home' | 'videos' | 'shorts' | 'posts' | 'playlists'>('home');
  const [subscribed, setSubscribed] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  // Image 6 Inspired Edit Profile Form State
  const [editName, setEditName] = useState(currentUser.displayName);
  const [editMobile, setEditMobile] = useState(currentUser.mobile);
  const [editGmail, setEditGmail] = useState(currentUser.gmail);
  const [editBio, setEditBio] = useState(currentUser.bio);
  const [aiKeywords, setAiKeywords] = useState('filmmaker, travel, music');
  const [avatarPrompt, setAvatarPrompt] = useState('warm sunlit portrait');
  const [busy, setBusy] = useState<string | null>(null);
  const [statement, setStatement] = useState('I never skip sleep for reels.');
  const [lieResult, setLieResult] = useState<{
    truthConfidence: number;
    verdict: string;
    detectedMood: string;
    recommendedUiColor: string;
    reasoning: string;
  } | null>(null);

  const channelPosts = posts.filter((p) => p.accountId === profileId);
  const longVideos = channelPosts.filter((p) => p.kind === 'video');
  const shorts = channelPosts.filter((p) => p.kind === 'reel');
  const communityPosts = channelPosts.filter((p) => p.kind === 'post' || p.kind === 'story');
  const pinnedItem = isOwnProfile
    ? posts.find((p) => currentUser.pinnedIds.includes(p.id)) || longVideos[0] || channelPosts[0]
    : longVideos[0] || channelPosts[0];

  const formatSubs = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));

  const generateAiBio = async () => {
    setBusy('bio');
    try {
      const res = await fetch('/api/ai/bio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ keywords: aiKeywords, style: 'short YouTube channel bio' }),
      });
      const data = await res.json();
      if (res.ok && data.bios?.[0]) {
        setEditBio(data.bios[0]);
        await onUpdateProfile({ bio: data.bios[0] });
      }
    } finally {
      setBusy(null);
    }
  };

  const generateAiAvatar = async () => {
    setBusy('avatar');
    try {
      const res = await fetch('/api/ai/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ prompt: avatarPrompt, mode: 'avatar' }),
      });
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        await onUpdateProfile({ avatar: data.imageUrl });
      }
    } finally {
      setBusy(null);
    }
  };

  const runLieDetector = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('lie');
    try {
      const res = await fetch('/api/ai/lie-detector', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ statement, handle: currentUser.userId }),
      });
      const data = await res.json();
      if (res.ok) setLieResult(data);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {!isOwnProfile && onBackFromCreator && (
        <button
          type="button"
          onClick={onBackFromCreator}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      )}

      {/* YouTube Channel Banner */}
      <div className="rounded-2xl overflow-hidden bg-slate-900 h-32 sm:h-44">
        <img src={coverBanner} alt="Channel Banner" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
      </div>

      {/* YouTube Channel Identity Row (with Image 6 green Edit button style) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 px-1">
        <div className="relative w-20 h-20 sm:w-28 sm:h-28 shrink-0">
          <img
            src={avatar}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="w-full h-full rounded-full object-cover border border-slate-200 dark:border-slate-800"
          />
          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow"
              aria-label="Edit photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <h1 className="text-2xl font-extrabold font-display tracking-tight flex items-center gap-1.5">
            <span className="truncate">{displayName}</span>
            <CheckCircle2 className="w-4 h-4 text-slate-500 shrink-0" />
            {isPrivate && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
            {userHandle} · {formatSubs(followers)} subscribers · {channelPosts.length} videos
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{bio}</p>

          <div className="flex flex-wrap items-center gap-2 pt-1.5">
            {isOwnProfile ? (
              <>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:opacity-90"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={onOpenCreate}
                  className="h-9 px-4 rounded-lg bg-slate-200/80 dark:bg-slate-800 text-xs font-semibold hover:opacity-90"
                >
                  Manage videos
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setSubscribed((s) => !s)}
                  className={`h-9 px-5 rounded-full text-xs font-semibold ${
                    subscribed
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                      : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  }`}
                >
                  {subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
                {pinnedItem && (
                  <button
                    type="button"
                    onClick={() => onTip(pinnedItem.id, 50)}
                    className="h-9 px-4 rounded-full bg-slate-200/80 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Thanks</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Private Account Gate for Public Visitors */}
      {!isOwnProfile && isPrivate ? (
        <div className="py-12 text-center space-y-2 border-t border-slate-200 dark:border-slate-800">
          <Lock className="w-7 h-7 mx-auto text-slate-400" />
          <p className="text-sm font-bold">This account is private</p>
          <p className="text-xs text-slate-500">Subscribe to see their videos and posts.</p>
        </div>
      ) : (
        <>
          {/* YouTube Channel Navigation Tabs */}
          <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-6 overflow-x-auto no-scrollbar px-1">
            {[
              { id: 'home', label: 'Home' },
              { id: 'videos', label: 'Videos' },
              { id: 'shorts', label: 'Shorts' },
              { id: 'posts', label: 'Posts' },
              ...(isOwnProfile ? [{ id: 'playlists', label: 'Downloads' }] : []),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setYtTab(tab.id as typeof ytTab)}
                className={`py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  ytTab === tab.id
                    ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {ytTab === 'home' && (
            <div className="space-y-6">
              {pinnedItem && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                  <div
                    onClick={() =>
                      onOpenPiP({
                        id: pinnedItem.id,
                        title: pinnedItem.title || pinnedItem.caption,
                        authorHandle: pinnedItem.authorHandle,
                        mediaUrl: pinnedItem.mediaUrl,
                        mediaType: pinnedItem.mediaType,
                        kind: pinnedItem.kind === 'reel' ? 'reel' : 'video',
                      })
                    }
                    className="sm:col-span-6 relative aspect-video rounded-xl overflow-hidden bg-slate-950 cursor-pointer group"
                  >
                    <img src={pinnedItem.mediaUrl} alt={pinnedItem.title || pinnedItem.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono-nums flex items-center gap-1">
                      <Play className="w-3 h-3 fill-white" />
                      {pinnedItem.durationSec ? `${Math.floor(pinnedItem.durationSec / 60)}:${String(pinnedItem.durationSec % 60).padStart(2, '0')}` : '0:30'}
                    </span>
                  </div>
                  <div className="sm:col-span-6 space-y-1.5">
                    <h3 className="text-base font-bold font-display">{pinnedItem.title || pinnedItem.caption}</h3>
                    <p className="text-xs text-slate-500 font-mono-nums">{pinnedItem.likes.toLocaleString()} views · Pinned</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {pinnedItem.caption}
                    </p>
                  </div>
                </div>
              )}

              {isOwnProfile && currentUser.highlights.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-sm font-bold font-display">Highlights</h4>
                  <div className="flex gap-4 overflow-x-auto no-scrollbar">
                    {currentUser.highlights.map((hl) => (
                      <div key={hl.id} className="flex flex-col items-center gap-1 shrink-0">
                        <img src={hl.cover} alt={hl.title} className="w-16 h-16 rounded-full object-cover border border-slate-300 dark:border-slate-700" />
                        <span className="text-xs font-medium max-w-[72px] truncate">{hl.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {shorts.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-sm font-bold font-display">Shorts</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {shorts.map((s) => (
                      <div key={s.id} className="space-y-1.5">
                        <div className="aspect-[9/16] rounded-xl overflow-hidden bg-slate-900">
                          <img src={s.mediaUrl} alt={s.caption} className="w-full h-full object-cover" />
                        </div>
                        <p className="text-xs font-semibold line-clamp-2">{s.title || s.caption}</p>
                        <p className="text-[11px] text-slate-500 font-mono-nums">{s.likes.toLocaleString()} views</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {ytTab === 'videos' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {longVideos.length === 0 ? (
                <p className="text-xs text-slate-500 col-span-full py-8 text-center">No videos yet.</p>
              ) : (
                longVideos.map((v) => (
                  <div
                    key={v.id}
                    onClick={() =>
                      onOpenPiP({
                        id: v.id,
                        title: v.title || v.caption,
                        authorHandle: v.authorHandle,
                        mediaUrl: v.mediaUrl,
                        mediaType: v.mediaType,
                        kind: 'video',
                      })
                    }
                    className="space-y-2 cursor-pointer group"
                  >
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900">
                      <img src={v.mediaUrl} alt={v.title || v.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      {v.durationSec && (
                        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono-nums">
                          {Math.floor(v.durationSec / 60)}:{String(v.durationSec % 60).padStart(2, '0')}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold line-clamp-2">{v.title || v.caption}</p>
                    <p className="text-xs text-slate-500 font-mono-nums">{v.likes.toLocaleString()} views</p>
                  </div>
                ))
              )}
            </div>
          )}

          {ytTab === 'shorts' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {shorts.length === 0 ? (
                <p className="text-xs text-slate-500 col-span-full py-8 text-center">No shorts yet.</p>
              ) : (
                shorts.map((s) => (
                  <div key={s.id} className="space-y-1.5">
                    <div className="aspect-[9/16] rounded-xl overflow-hidden bg-slate-900">
                      <img src={s.mediaUrl} alt={s.caption} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-xs font-semibold line-clamp-2">{s.title || s.caption}</p>
                    <p className="text-[11px] text-slate-500 font-mono-nums">{s.likes.toLocaleString()} views</p>
                  </div>
                ))
              )}
            </div>
          )}

          {ytTab === 'posts' && (
            <div className="space-y-3">
              {communityPosts.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No posts yet.</p>
              ) : (
                communityPosts.map((p) => (
                  <div key={p.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <img src={p.authorAvatar} alt={p.authorName} className="w-8 h-8 rounded-full object-cover" />
                      <span className="text-xs font-bold">{p.authorName}</span>
                    </div>
                    <p className="text-sm">{p.caption}</p>
                    <img src={p.mediaUrl} alt={p.caption} className="w-full max-h-72 object-cover rounded-xl" />
                  </div>
                ))
              )}
            </div>
          )}

          {ytTab === 'playlists' && isOwnProfile && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {offlinePosts.length === 0 ? (
                <p className="text-xs text-slate-500 col-span-full py-8 text-center">No downloads yet.</p>
              ) : (
                offlinePosts.map((item) => (
                  <div key={item.id} className="space-y-1.5">
                    <div className="aspect-video rounded-xl overflow-hidden bg-slate-900">
                      <img src={item.mediaUrl} alt={item.title || item.caption} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-xs font-semibold truncate">{item.title || item.caption}</p>
                    <p className="text-[11px] text-slate-500">Downloaded</p>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* Image 6 Clean "Edit Profile" Modal ("Your Information" layout) */}
      {customizeOpen && isOwnProfile && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setCustomizeOpen(false)}>
          <div className="w-full max-w-md bg-[#f2f4f3] dark:bg-slate-900 rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setCustomizeOpen(false)} className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center shadow-xs">
                <X className="w-4 h-4" />
              </button>
              <span className="px-4 py-1 rounded-full bg-white dark:bg-slate-800 text-xs font-bold shadow-xs">Edit Profile</span>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateProfile({
                    displayName: editName,
                    mobile: editMobile,
                    gmail: editGmail,
                    bio: editBio,
                  });
                  setCustomizeOpen(false);
                }}
                className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs"
                aria-label="Save"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>

            <div className="relative w-20 h-20 mx-auto">
              <img src={avatar} alt={displayName} className="w-full h-full rounded-full object-cover border-2 border-white shadow" />
              <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center shadow">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-white dark:bg-slate-800 text-xs font-bold shadow-xs">Your Information</span>

              <div>
                <label className="text-[11px] font-semibold text-slate-500">Full Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 px-3 mt-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-500">Phone</label>
                <input
                  type="tel"
                  value={editMobile}
                  onChange={(e) => setEditMobile(e.target.value)}
                  className="w-full h-10 px-3 mt-1 rounded-xl bg-white dark:bg-slate-800 border border-emerald-500/60 text-xs font-mono-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-500">Email Id</label>
                <input
                  type="email"
                  value={editGmail}
                  onChange={(e) => setEditGmail(e.target.value)}
                  className="w-full h-10 px-3 mt-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-500">Bio</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  rows={2}
                  className="w-full p-3 mt-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-bold">Creator AI Tools</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiKeywords}
                  onChange={(e) => setAiKeywords(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-slate-800 text-xs"
                />
                <button type="button" onClick={generateAiBio} disabled={busy !== null} className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{busy === 'bio' ? '...' : 'AI Bio'}</span>
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={avatarPrompt}
                  onChange={(e) => setAvatarPrompt(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-slate-800 text-xs"
                />
                <button type="button" onClick={generateAiAvatar} disabled={busy !== null} className="h-9 px-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1">
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{busy === 'avatar' ? '...' : 'AI DP'}</span>
                </button>
              </div>
            </div>

            <form onSubmit={runLieDetector} className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-emerald-600" />
                <span>Mood & Lie Detector</span>
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-slate-800 text-xs"
                />
                <button type="submit" disabled={busy === 'lie'} className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
                  {busy === 'lie' ? '...' : 'Scan'}
                </button>
              </div>
              {lieResult && (
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 text-xs flex items-center justify-between">
                  <span>{lieResult.verdict} ({lieResult.truthConfidence}%)</span>
                  <button
                    type="button"
                    onClick={() => onChangeMoodColor((['ocean', 'emerald', 'rose', 'amber', 'violet'].includes(lieResult.recommendedUiColor) ? lieResult.recommendedUiColor : 'ocean') as MoodThemeId)}
                    className="font-bold text-emerald-600"
                  >
                    Apply {lieResult.recommendedUiColor}
                  </button>
                </div>
              )}
            </form>

            <button
              type="button"
              onClick={onSyncCloudBackup}
              className="w-full h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Sync Cloud Backup</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
