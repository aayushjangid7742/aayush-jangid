import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  Clapperboard,
  Plus,
  MessageCircle,
  Heart,
  Settings,
  Search,
  Moon,
  Sun,
  WifiOff,
  ChevronDown,
  Users,
  CheckCircle2,
  PlusSquare,
} from 'lucide-react';
import {
  AppTab,
  DirectoryUser,
  DynamicIconId,
  LanguageCode,
  MoodThemeId,
  PiPMediaItem,
  SocialPost,
  UserAccount,
} from './types';
import { ALL_500_SETTINGS } from './data/settingsCatalog';
import { LANGUAGE_LABELS, t } from './data/translations';
import { encryptMediaPayload, getOfflineSavedPosts, toggleOfflineSavePost } from './utils/cryptoAndStorage';
import { DynamicBrandIcon } from './components/DynamicBrandIcon';
import { AuthScreen } from './components/AuthScreen';
import { getSavedAppPermissions, PermissionsOnboardingModal } from './components/PermissionsOnboardingModal';
import { AppLockOverlay, ScreenPeepCurtain, ZeroScrollModal } from './components/SecurityOverlays';
import { HomeFeedView } from './components/HomeFeedView';
import { ReelsAndWatchPartyView } from './components/ReelsAndWatchPartyView';
import { CameraAndStudioView } from './components/CameraAndStudioView';
import { MessagesAndVoiceView } from './components/MessagesAndVoiceView';
import { ProfileHybridView } from './components/ProfileHybridView';
import { Settings500Modal } from './components/Settings500Modal';
import { AccountSwitcherSheet } from './components/AccountSwitcherSheet';
import { InstantSearchModal, NotificationsDrawer, PiPMiniPlayer } from './components/InstantSearchAndNotifications';

const SESSION_TOKEN_KEY = 'enjoy_session_token_v1';

function buildDefaultSettingsMap(): Record<string, boolean | string | number> {
  const map: Record<string, boolean | string | number> = {};
  for (const s of ALL_500_SETTINGS) {
    map[s.id] = s.defaultValue;
  }
  return map;
}

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authBootstrapped, setAuthBootstrapped] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [createInitialKind, setCreateInitialKind] = useState<'story' | 'post' | 'reel' | 'video'>('reel');
  const [viewedCreator, setViewedCreator] = useState<DirectoryUser | null>(null);

  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [directory, setDirectory] = useState<DirectoryUser[]>([]);
  const [offlinePosts, setOfflinePosts] = useState<SocialPost[]>(() => getOfflineSavedPosts());

  const [settingsMap, setSettingsMap] = useState<Record<string, boolean | string | number>>(buildDefaultSettingsMap);

  // Overlays & Modals
  const [showSettings500, setShowSettings500] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [pipItem, setPipItem] = useState<PiPMediaItem | null>(null);

  // Security & Wellness States
  const [appLocked, setAppLocked] = useState(false);
  const [peepCurtainVisible, setPeepCurtainVisible] = useState(false);
  const [zeroScrollTriggered, setZeroScrollTriggered] = useState(false);
  const [scrollSecondsElapsed, setScrollSecondsElapsed] = useState(0);

  // Long-press timer for bottom Profile DP button
  const holdTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  // Derived active settings
  const darkMode = Boolean(settingsMap.ui_dark_mode);
  const moodColor = (settingsMap.ui_mood_color as MoodThemeId) || 'ocean';
  const dynamicIcon = (settingsMap.ui_dynamic_icon as DynamicIconId) || 'prism';
  const language = (settingsMap.ui_language as LanguageCode) || 'en';
  const dataSaverMode = Boolean(settingsMap.perf_data_saver);
  const batteryLite = Boolean(settingsMap.perf_battery_lite);
  const offlineMode = Boolean(settingsMap.perf_offline_mode);
  const ghostMode = Boolean(settingsMap.priv_ghost_mode);
  const screenPeepAlert = Boolean(settingsMap.priv_screen_peep_alert);
  const realtimeEncryption = Boolean(settingsMap.sec_realtime_encryption);
  const invisibleWatermark = Boolean(settingsMap.priv_invisible_watermark);
  const storyMusicSync = Boolean(settingsMap.feed_story_music_sync);
  const autoScrollPace = String(settingsMap.vid_auto_scroll_pace || 'Off');
  const zeroScrollLimit = String(settingsMap.vid_zero_scroll_timer || 'Off');
  const chatTheme = String(settingsMap.msg_custom_theme || 'Violet Glow');
  const pipEnabled = Boolean(settingsMap.vid_pip_mini_player);

  // Restore saved login session once on launch
  useEffect(() => {
    const savedToken = localStorage.getItem(SESSION_TOKEN_KEY);
    if (!savedToken) {
      setAuthBootstrapped(true);
      return;
    }
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${savedToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setToken(savedToken);
          setCurrentUser(data.user);
          setSettingsMap((prev) => ({
            ...prev,
            ...data.user.settings,
            priv_account_private: data.user.isPrivate,
          }));
          if (!getSavedAppPermissions()?.prompted) {
            setShowPermissionsModal(true);
          }
        } else {
          localStorage.removeItem(SESSION_TOKEN_KEY);
        }
      })
      .catch(() => {})
      .finally(() => setAuthBootstrapped(true));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');

    root.setAttribute('data-mood', moodColor);
    root.dir = language === 'ar' ? 'rtl' : 'ltr';

    if (batteryLite) root.classList.add('battery-lite');
    else root.classList.remove('battery-lite');
  }, [darkMode, moodColor, language, batteryLite]);

  useEffect(() => {
    if (!screenPeepAlert || !currentUser) return;
    const onBlurOrHide = () => setPeepCurtainVisible(true);
    window.addEventListener('blur', onBlurOrHide);
    const onVis = () => {
      if (document.hidden) setPeepCurtainVisible(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [screenPeepAlert, currentUser]);

  useEffect(() => {
    if (!currentUser || zeroScrollLimit === 'Off') {
      setScrollSecondsElapsed(0);
      return;
    }
    const mins = parseInt(zeroScrollLimit, 10) || 15;
    const limitSecs = mins * 60;
    const id = window.setInterval(() => {
      setScrollSecondsElapsed((prev) => {
        if (prev + 1 >= limitSecs) {
          setZeroScrollTriggered(true);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [currentUser, zeroScrollLimit]);

  const refreshFeed = async () => {
    if (offlineMode) {
      setPosts(getOfflineSavedPosts());
      return;
    }
    try {
      const [pRes, dRes] = await Promise.all([fetch('/api/posts'), fetch('/api/users/directory')]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setPosts(pData.posts || []);
      }
      if (dRes.ok) {
        const dData = await dRes.json();
        setDirectory(dData.users || []);
      }
    } catch {
      setPosts(getOfflineSavedPosts());
    }
  };

  useEffect(() => {
    if (currentUser) refreshFeed();
  }, [currentUser?.accountId, offlineMode]);

  const handleAuthenticated = (newToken: string, user: UserAccount, rememberLogin = true) => {
    setToken(newToken);
    setCurrentUser(user);
    if (rememberLogin) {
      localStorage.setItem(SESSION_TOKEN_KEY, newToken);
    } else {
      localStorage.removeItem(SESSION_TOKEN_KEY);
    }
    setSettingsMap((prev) => ({
      ...prev,
      ...user.settings,
      priv_account_private: user.isPrivate,
    }));
    // Ask permissions ONLY ONCE across installs/app data wipes
    if (!getSavedAppPermissions()?.prompted) {
      setShowPermissionsModal(true);
    }
  };

  const handleUpdateProfile = async (patch: Partial<UserAccount>) => {
    if (!token || !currentUser) return;
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setCurrentUser(data.user);
    }
  };

  const handleUpdateSetting = (id: string, value: boolean | string | number) => {
    setSettingsMap((prev) => {
      const next = { ...prev, [id]: value };
      if (id === 'priv_account_private') {
        handleUpdateProfile({ isPrivate: Boolean(value), settings: next });
      } else if (id === 'sec_biometric_lock') {
        handleUpdateProfile({ biometricEnabled: Boolean(value), settings: next });
      } else {
        handleUpdateProfile({ settings: next });
      }
      return next;
    });
  };

  const handleCloudBackup = async () => {
    if (!token || !currentUser) return;
    const payload = JSON.stringify({
      user: currentUser,
      settings: settingsMap,
      offlinePosts,
      backedUpAt: new Date().toISOString(),
    });
    const encrypted = await encryptMediaPayload(payload, currentUser.accountId);
    await fetch('/api/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ encryptedBackup: encrypted }),
    });
  };

  const handleDownloadEncryptedBackup = async () => {
    if (!currentUser) return;
    const payload = JSON.stringify({
      user: currentUser,
      settings: settingsMap,
      offlinePosts,
      exportedAt: new Date().toISOString(),
    });
    const encrypted = await encryptMediaPayload(payload, currentUser.accountId);
    const blob = new Blob([JSON.stringify({ app: 'Enjoy', format: 'AES-GCM-256', data: encrypted }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentUser.userId.replace('@', '')}_backup.enjoy`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSafeLogout = () => {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    setToken(null);
    setCurrentUser(null);
    setShowSettings500(false);
    setAppLocked(false);
    setPipItem(null);
    setViewedCreator(null);
  };

  const handleSwitchDemoAccount = async (handle: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: handle, mode: 'password', password: 'zestora123' }),
    });
    if (res.ok) {
      const data = await res.json();
      localStorage.setItem(SESSION_TOKEN_KEY, data.token);
      setToken(data.token);
      setCurrentUser(data.user);
      setViewedCreator(null);
    } else {
      handleSafeLogout();
    }
  };

  const openCreatorProfile = (accountId: string) => {
    if (accountId === currentUser?.accountId) {
      setViewedCreator(null);
      setActiveTab('profile');
      return;
    }
    const found = directory.find((u) => u.accountId === accountId);
    if (found) {
      setViewedCreator(found);
      setActiveTab('profile');
    }
  };

  const handleLike = async (postId: string, forceLike = false) => {
    if (!token) return;
    const res = await fetch(`/api/posts/${postId}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ forceLike }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
    }
  };

  const handleComment = async (postId: string, text: string) => {
    if (!token) return;
    const res = await fetch(`/api/posts/${postId}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
    }
  };

  const handleVote = async (postId: string, optionId: string) => {
    const res = await fetch(`/api/posts/${postId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ optionId }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
    }
  };

  const handleTip = async (postId: string, amount: number) => {
    if (!token) return;
    const res = await fetch(`/api/posts/${postId}/tip`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ amount }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
    }
  };

  const handleToggleOffline = (post: SocialPost) => {
    const res = toggleOfflineSavePost(post);
    setOfflinePosts(res.list);
  };

  const handleTogglePin = async (postId: string) => {
    if (!currentUser) return;
    const exists = currentUser.pinnedIds.includes(postId);
    const nextPinned = exists
      ? currentUser.pinnedIds.filter((id) => id !== postId)
      : [postId, ...currentUser.pinnedIds].slice(0, 6);
    await handleUpdateProfile({ pinnedIds: nextPinned });
  };

  const handleSaveHighlight = async (story: SocialPost) => {
    if (!currentUser) return;
    const exists = currentUser.highlights.some((h) => h.items.includes(story.id));
    if (exists) return;
    const nextHl = [
      {
        id: `hl_${Date.now()}`,
        title: story.title || story.caption.slice(0, 14) || 'Highlight',
        cover: story.mediaUrl,
        items: [story.id],
      },
      ...currentUser.highlights,
    ];
    await handleUpdateProfile({ highlights: nextHl });
  };

  // Profile DP Long-Press handlers (450ms hold opens half-page Account Switcher!)
  const startProfileHold = () => {
    longPressedRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      setShowAccountSwitcher(true);
    }, 450);
  };

  const endProfileHold = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const reelsList = useMemo(() => posts.filter((p) => p.kind === 'reel'), [posts]);
  const offlineIds = useMemo(() => offlinePosts.map((p) => p.id), [offlinePosts]);

  if (!authBootstrapped) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <DynamicBrandIcon iconId="prism" size={48} />
      </div>
    );
  }

  if (!currentUser || !token) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* TOP BAR (Image 9): Left = Rainbow E + Enjoy | Center = Rounded Search Pill | Right = Heart & Settings */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-5">
          <button
            type="button"
            onClick={() => {
              setViewedCreator(null);
              setActiveTab('home');
            }}
            className="flex items-center gap-2 shrink-0"
          >
            <DynamicBrandIcon iconId={dynamicIcon} size={30} />
            <span className="text-lg font-extrabold tracking-tight font-display whitespace-nowrap">Enjoy</span>
          </button>

          {/* Center Rounded Search Bar (Image 9) */}
          <button
            type="button"
            onClick={() => setShowSearch(true)}
            className="flex-1 max-w-xs h-9 px-3.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs flex items-center gap-2 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>Search...</span>
          </button>

          {/* Right: Heart (Notifications) & Settings */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowNotifications(true)}
              className="relative w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              aria-label="Notifications"
            >
              <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
            </button>
            <button
              type="button"
              onClick={() => setShowSettings500(true)}
              className="w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {offlineMode && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-center text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode</span>
        </div>
      )}

      {/* MAIN 3-COLUMN WORKSPACE */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 pb-24 lg:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4 sticky top-20">
          <nav className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 space-y-1">
            {[
              { id: 'home', label: t(language, 'home'), icon: Home },
              { id: 'reel', label: t(language, 'reel'), icon: Clapperboard },
              { id: 'create', label: t(language, 'create'), icon: PlusSquare },
              { id: 'message', label: t(language, 'message'), icon: MessageCircle },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setViewedCreator(null);
                    setActiveTab(item.id as AppTab);
                  }}
                  className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    active ? 'accent-bg' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Profile Button with DP + Hold-to-Switch Account */}
            <button
              type="button"
              onMouseDown={startProfileHold}
              onMouseUp={endProfileHold}
              onMouseLeave={endProfileHold}
              onTouchStart={startProfileHold}
              onTouchEnd={endProfileHold}
              onContextMenu={(e) => {
                e.preventDefault();
                setShowAccountSwitcher(true);
              }}
              onClick={() => {
                if (!longPressedRef.current) {
                  setViewedCreator(null);
                  setActiveTab('profile');
                }
              }}
              className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors ${
                activeTab === 'profile' ? 'accent-bg' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Hold to switch account"
            >
              <span className="flex items-center gap-3">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.displayName}
                  className="w-5 h-5 rounded-full object-cover border border-white/60"
                />
                <span>{t(language, 'profile')}</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>
          </nav>

          {/* Clean Creators List */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500">Creators</h3>
              <button
                type="button"
                onClick={() => setActiveTab('reel')}
                className="text-[11px] font-semibold accent-text flex items-center gap-1"
              >
                <Users className="w-3 h-3" />
                <span>Reels</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {directory.slice(0, 4).map((u) => (
                <button
                  key={u.accountId}
                  type="button"
                  onClick={() => openCreatorProfile(u.accountId)}
                  className="w-full text-left flex items-center gap-2.5 min-w-0 hover:opacity-80"
                >
                  <img src={u.avatar} alt={u.displayName} className="w-8 h-8 rounded-full object-cover shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate flex items-center gap-1">
                      <span>{u.displayName}</span>
                      <CheckCircle2 className="w-3 h-3 accent-text shrink-0" />
                    </p>
                    <p className="text-[10px] font-mono-nums text-slate-500 truncate">{u.userId}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Stage */}
        <section className="lg:col-span-6 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={batteryLite ? { duration: 0.05 } : { type: 'spring', stiffness: 320, damping: 28 }}
            >
              {activeTab === 'home' && (
                <HomeFeedView
                  currentUser={currentUser}
                  posts={posts}
                  offlineIds={offlineIds}
                  dataSaverMode={dataSaverMode}
                  storyMusicSync={storyMusicSync}
                  onOpenCameraSwipe={() => {
                    setCreateInitialKind('reel');
                    setActiveTab('create');
                  }}
                  onOpenCreate={(k) => {
                    setCreateInitialKind(k);
                    setActiveTab('create');
                  }}
                  onOpenReelsTab={() => setActiveTab('reel')}
                  onOpenUserProfile={openCreatorProfile}
                  onLike={handleLike}
                  onComment={handleComment}
                  onVote={handleVote}
                  onTip={handleTip}
                  onToggleOffline={handleToggleOffline}
                  onTogglePin={handleTogglePin}
                  onSaveHighlight={handleSaveHighlight}
                  onOpenPiP={(item) => {
                    if (pipEnabled) setPipItem(item);
                  }}
                />
              )}

              {activeTab === 'reel' && (
                <ReelsAndWatchPartyView
                  currentUser={currentUser}
                  reels={reelsList.length > 0 ? reelsList : posts}
                  autoScrollPace={autoScrollPace}
                  onChangeAutoScrollPace={(pace) => handleUpdateSetting('vid_auto_scroll_pace', pace)}
                  onLike={handleLike}
                  onComment={handleComment}
                  onTip={handleTip}
                  onRemix={() => {
                    setCreateInitialKind('reel');
                    setActiveTab('create');
                  }}
                  onOpenCamera={() => {
                    setCreateInitialKind('reel');
                    setActiveTab('create');
                  }}
                  onOpenUserProfile={openCreatorProfile}
                  onOpenPiP={(item) => {
                    if (pipEnabled) setPipItem(item);
                  }}
                />
              )}

              {activeTab === 'create' && (
                <CameraAndStudioView
                  currentUser={currentUser}
                  token={token}
                  initialKind={createInitialKind}
                  realtimeEncryptionEnabled={realtimeEncryption}
                  invisibleWatermarkEnabled={invisibleWatermark}
                  onPublished={(newPost) => {
                    setPosts((prev) => [newPost, ...prev]);
                    setActiveTab(newPost.kind === 'reel' ? 'reel' : 'home');
                  }}
                  onClose={() => setActiveTab('home')}
                />
              )}

              {activeTab === 'message' && (
                <MessagesAndVoiceView
                  currentUser={currentUser}
                  token={token}
                  ghostMode={ghostMode}
                  onToggleGhostMode={() => handleUpdateSetting('priv_ghost_mode', !ghostMode)}
                  chatTheme={chatTheme}
                  onChangeChatTheme={(theme) => handleUpdateSetting('msg_custom_theme', theme)}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileHybridView
                  currentUser={currentUser}
                  viewedCreator={viewedCreator}
                  token={token}
                  posts={posts}
                  offlinePosts={offlinePosts}
                  onBackFromCreator={() => setViewedCreator(null)}
                  onUpdateProfile={handleUpdateProfile}
                  onChangeMoodColor={(c) => handleUpdateSetting('ui_mood_color', c)}
                  onSyncCloudBackup={handleCloudBackup}
                  onOpenCreate={() => setActiveTab('create')}
                  onOpenPiP={(item) => {
                    if (pipEnabled) setPipItem(item);
                  }}
                  onTip={handleTip}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Desktop Right Appearance & Shortcuts Rail */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4 sticky top-20">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500">Appearance</h3>
              <button
                type="button"
                onClick={() => handleUpdateSetting('ui_dark_mode', !darkMode)}
                className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Light' : 'Dark'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {([
                { id: 'ocean', hex: '#0284c7' },
                { id: 'emerald', hex: '#059669' },
                { id: 'rose', hex: '#e11d48' },
                { id: 'amber', hex: '#d97706' },
                { id: 'violet', hex: '#7c3aed' },
                { id: 'ink', hex: '#18181b' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleUpdateSetting('ui_mood_color', m.id)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    moodColor === m.id ? 'scale-110 border-slate-900 dark:border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: m.hex }}
                  aria-label={`Theme ${m.id}`}
                />
              ))}
            </div>

            <select
              value={language}
              onChange={(e) => handleUpdateSetting('ui_language', e.target.value)}
              className="w-full h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </aside>
      </main>

      {/* BOTTOM NAVIGATION BAR (Image 9): Home, Reels, Black Circle +, Messages, Profile DP with Hold-to-Switch */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1 select-none">
        {[
          { id: 'home', label: t(language, 'home'), icon: Home },
          { id: 'reel', label: t(language, 'reel'), icon: Clapperboard },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setViewedCreator(null);
                setActiveTab(item.id as AppTab);
              }}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-90 ${
                active ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {active && <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-pink-500 to-amber-400" />}
              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}

        {/* Centered Solid Black Circular + Button (Image 9) */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              setViewedCreator(null);
              setActiveTab('create');
            }}
            className="w-11 h-11 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shadow-md active:scale-90 transition-transform"
            aria-label="Create"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* Messages Tab */}
        <button
          type="button"
          onClick={() => {
            setViewedCreator(null);
            setActiveTab('message');
          }}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-90 ${
            activeTab === 'message' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {activeTab === 'message' && <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-pink-500 to-amber-400" />}
          <MessageCircle className="w-5 h-5" />
          <span className="text-[10px] tracking-tight whitespace-nowrap">{t(language, 'message')}</span>
        </button>

        {/* Profile DP Button (Tap = Open Profile, Hold = Open Half-Page Account Switcher!) */}
        <button
          type="button"
          onMouseDown={startProfileHold}
          onMouseUp={endProfileHold}
          onMouseLeave={endProfileHold}
          onTouchStart={startProfileHold}
          onTouchEnd={endProfileHold}
          onContextMenu={(e) => {
            e.preventDefault();
            setShowAccountSwitcher(true);
          }}
          onClick={() => {
            if (!longPressedRef.current) {
              setViewedCreator(null);
              setActiveTab('profile');
            }
          }}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-90 ${
            activeTab === 'profile' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
          title="Hold to switch account"
        >
          {activeTab === 'profile' && <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-pink-500 to-amber-400" />}
          <img
            src={currentUser.avatar}
            alt={currentUser.displayName}
            className={`w-6 h-6 rounded-full object-cover ${
              activeTab === 'profile' ? 'ring-2 ring-slate-900 dark:ring-white' : 'border border-slate-300 dark:border-slate-700'
            }`}
          />
          <span className="text-[10px] tracking-tight whitespace-nowrap">{t(language, 'profile')}</span>
        </button>
      </nav>

      {/* Floating PiP Mini Player */}
      {pipItem && pipEnabled && (
        <PiPMiniPlayer
          item={pipItem}
          onExpand={() => {
            setActiveTab(pipItem.kind === 'reel' ? 'reel' : 'home');
            setPipItem(null);
          }}
          onClose={() => setPipItem(null)}
        />
      )}

      {/* Instagram-Style First-Launch Permissions Modal (Asked ONCE per install/app data wipe) */}
      {showPermissionsModal && (
        <PermissionsOnboardingModal
          onComplete={() => {
            setShowPermissionsModal(false);
          }}
        />
      )}

      {/* Instagram-style Half-Page Account Switcher */}
      <AnimatePresence>
        {showAccountSwitcher && (
          <AccountSwitcherSheet
            currentUser={currentUser}
            accounts={directory}
            onSwitchAccount={handleSwitchDemoAccount}
            onAddNewAccount={handleSafeLogout}
            onClose={() => setShowAccountSwitcher(false)}
          />
        )}
      </AnimatePresence>

      {/* Image 8 Dark Navy Card Settings (with all 500 sub-settings) */}
      {showSettings500 && (
        <Settings500Modal
          currentUser={currentUser}
          token={token}
          settingsState={settingsMap}
          onUpdateSetting={handleUpdateSetting}
          onCloudBackup={handleCloudBackup}
          onDownloadEncryptedBackup={handleDownloadEncryptedBackup}
          onOpenAccountSwitcher={() => {
            setShowSettings500(false);
            setShowAccountSwitcher(true);
          }}
          onSafeLogout={handleSafeLogout}
          onClose={() => setShowSettings500(false)}
        />
      )}

      {/* Instagram/YouTube Explore Search */}
      {showSearch && (
        <InstantSearchModal
          posts={posts}
          onClose={() => setShowSearch(false)}
          onJumpToTab={(tab) => setActiveTab(tab)}
          onOpenUserProfile={openCreatorProfile}
        />
      )}

      {/* Notifications Drawer */}
      {showNotifications && (
        <NotificationsDrawer
          onClose={() => setShowNotifications(false)}
          onOpenWatchParty={() => setActiveTab('reel')}
        />
      )}

      {/* Security & Wellness Overlays */}
      {appLocked && (
        <AppLockOverlay
          expectedPin={currentUser.appLockPin}
          biometricEnabled={currentUser.biometricEnabled}
          userHandle={currentUser.userId}
          onUnlock={() => setAppLocked(false)}
        />
      )}

      {peepCurtainVisible && <ScreenPeepCurtain onDismiss={() => setPeepCurtainVisible(false)} />}

      {zeroScrollTriggered && (
        <ZeroScrollModal
          limitLabel={`${zeroScrollLimit} (${scrollSecondsElapsed}s)`}
          onResetTimer={() => {
            setZeroScrollTriggered(false);
            setScrollSecondsElapsed(0);
          }}
          onDismiss={() => setZeroScrollTriggered(false)}
        />
      )}
    </div>
  );
}
