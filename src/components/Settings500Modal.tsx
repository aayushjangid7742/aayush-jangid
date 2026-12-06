import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Search,
  ChevronRight,
  ChevronLeft,
  Lock,
  Shield,
  Sparkles,
  Camera,
  Film,
  Bookmark,
  MessageCircle,
  Palette,
  BatteryCharging,
  CloudUpload,
  LogOut,
  Download,
  User,
  Bell,
  Moon,
  Globe,
  Link2,
  HelpCircle,
  FileText,
  KeyRound,
  RotateCcw,
} from 'lucide-react';
import { ALL_500_SETTINGS, SETTING_CATEGORIES } from '../data/settingsCatalog';
import { MoodThemeId, UserAccount } from '../types';
import { APP_PERMISSIONS_STORAGE_KEY } from './PermissionsOnboardingModal';

interface Settings500ModalProps {
  currentUser: UserAccount;
  token: string;
  settingsState: Record<string, boolean | string | number>;
  initialQuery?: string;
  onUpdateSetting: (id: string, value: boolean | string | number) => void;
  onCloudBackup: () => Promise<void>;
  onDownloadEncryptedBackup: () => Promise<void>;
  onOpenAccountSwitcher: () => void;
  onSafeLogout: () => void;
  onClose: () => void;
}

const CATEGORY_META: Record<string, { title: string; icon: typeof Shield; cardBg: string }> = {
  'Privacy & Ghost Shield': {
    title: 'Privacy & Ghost Shield',
    icon: Lock,
    cardBg: 'from-blue-700/90 to-indigo-800/90',
  },
  'Security, Locks & Encryption': {
    title: 'Security & 2FA',
    icon: Shield,
    cardBg: 'from-emerald-600/90 to-teal-700/90',
  },
  'Camera, Lenses & Voice Control': {
    title: 'Camera & Lenses',
    icon: Camera,
    cardBg: 'from-purple-600/90 to-indigo-700/90',
  },
  'AI Studio & Media Enhancement': {
    title: 'AI & Media Studio',
    icon: Sparkles,
    cardBg: 'from-fuchsia-600/90 to-purple-700/90',
  },
  'Reels, Video Player & PiP': {
    title: 'Reels & Playback',
    icon: Film,
    cardBg: 'from-sky-600/90 to-cyan-700/90',
  },
  'Feed, Stories & Highlights': {
    title: 'Stories & Posts',
    icon: Bookmark,
    cardBg: 'from-amber-600/90 to-orange-700/90',
  },
  'Messaging, Calls & Themes': {
    title: 'Messages & Calls',
    icon: MessageCircle,
    cardBg: 'from-teal-600/90 to-emerald-700/90',
  },
  'UI Mood, Dynamic Icons & Language': {
    title: 'Color Theme & Language',
    icon: Palette,
    cardBg: 'from-cyan-500/90 to-teal-600/90',
  },
  'Data Saver, Offline & Battery': {
    title: 'Data & Storage',
    icon: BatteryCharging,
    cardBg: 'from-amber-700/90 to-orange-800/90',
  },
  'Creator Studio, Upload & Backup': {
    title: 'Creator & Backup',
    icon: CloudUpload,
    cardBg: 'from-rose-600/90 to-pink-700/90',
  },
};

export function Settings500Modal({
  currentUser,
  token,
  settingsState,
  initialQuery = '',
  onUpdateSetting,
  onCloudBackup,
  onDownloadEncryptedBackup,
  onOpenAccountSwitcher,
  onSafeLogout,
  onClose,
}: Settings500ModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [permFeedback, setPermFeedback] = useState<string | null>(null);

  // Change Password / Login Settings Panel
  const [showChangePass, setShowChangePass] = useState(false);
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);

  const isPrivate = Boolean(settingsState.priv_account_private ?? currentUser.isPrivate);
  const darkMode = Boolean(settingsState.ui_dark_mode);
  const moodColor = (settingsState.ui_mood_color as MoodThemeId) || 'ocean';

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_500_SETTINGS.filter(
      (s) => s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
    );
  }, [query]);

  const categoryItems = useMemo(() => {
    if (!selectedCategory) return [];
    return ALL_500_SETTINGS.filter((s) => s.category === selectedCategory);
  }, [selectedCategory]);

  const renderSettingRow = (setting: (typeof ALL_500_SETTINGS)[number]) => {
    const currentVal = settingsState[setting.id] ?? setting.defaultValue;
    return (
      <div key={setting.id} className="py-3.5 px-3 rounded-2xl bg-white/10 flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-white">{setting.title}</p>
          <p className="text-xs text-slate-300 leading-snug">{setting.description}</p>
        </div>
        <div className="shrink-0">
          {setting.type === 'toggle' ? (
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(currentVal)}
              onClick={() => onUpdateSetting(setting.id, !currentVal)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                currentVal ? 'bg-emerald-400 justify-end' : 'bg-white/25 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          ) : (
            <select
              value={String(currentVal)}
              onChange={(e) => onUpdateSetting(setting.id, e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-slate-900/90 text-white text-xs font-medium border border-white/15 focus:outline-none"
            >
              {setting.options?.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    );
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
    });
    const data = await res.json();
    if (res.ok) {
      setPassMsg('Password updated!');
      setCurrPass('');
      setNewPass('');
    } else {
      setPassMsg(data.error || 'Could not update password');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="w-full max-w-xl h-[90vh] bg-[#0b0e36] text-white border border-white/15 rounded-3xl flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Image 8 Top Header */}
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (showChangePass) setShowChangePass(false);
              else if (selectedCategory && !query.trim()) setSelectedCategory(null);
              else onClose();
            }}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
            aria-label="Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-sm font-extrabold tracking-widest uppercase">
            {showChangePass
              ? 'LOGIN & PASSWORD'
              : selectedCategory && !query.trim()
                ? (CATEGORY_META[selectedCategory]?.title || selectedCategory).toUpperCase()
                : 'SETTINGS'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="px-4 py-2.5 border-b border-white/10">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-300 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search settings..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/10 text-white placeholder:text-slate-400 text-xs focus:outline-none"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {showChangePass ? (
            <form onSubmit={handleChangePassword} className="space-y-3 bg-white/10 p-4 rounded-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">Update Login Password</p>
              <input
                type="password"
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
                placeholder="Current password (optional if OTP)"
                className="w-full h-10 px-3 rounded-xl bg-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none"
              />
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New password (min 4 chars)"
                required
                className="w-full h-10 px-3 rounded-xl bg-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none"
              />
              {passMsg && <p className="text-xs text-emerald-300">{passMsg}</p>}
              <button type="submit" className="w-full h-10 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-bold">
                Save Password
              </button>
            </form>
          ) : query.trim() ? (
            <div className="space-y-2">
              {searchResults.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400">No settings found.</p>
              ) : (
                searchResults.map(renderSettingRow)
              )}
            </div>
          ) : selectedCategory ? (
            <div className="space-y-2">{categoryItems.map(renderSettingRow)}</div>
          ) : (
            <>
              {/* Image 8 Cyan-to-Coral Gradient User Profile Card */}
              <div className="rounded-3xl p-5 bg-gradient-to-r from-cyan-400 via-sky-500 to-rose-400 text-center space-y-2 shadow-lg">
                <div className="relative w-16 h-16 mx-auto">
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.displayName}
                    className="w-full h-full rounded-full object-cover border-2 border-white shadow"
                  />
                  <button
                    type="button"
                    onClick={onOpenAccountSwitcher}
                    className="absolute -bottom-1 -right-2 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold shadow"
                  >
                    Edit
                  </button>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">{currentUser.displayName}</h3>
                  <p className="text-xs text-white/90">{currentUser.gmail || currentUser.userId}</p>
                </div>
              </div>

              {/* ACCOUNT Section (Image 8 Colorful Cards) */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold tracking-wider text-slate-300 uppercase px-1">ACCOUNT</p>

                <button
                  type="button"
                  onClick={onOpenAccountSwitcher}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-blue-800/90 to-blue-600/90 flex items-center justify-between"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <User className="w-4 h-4 text-sky-300" />
                    <span>Accounts Center</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/70" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowChangePass(true)}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-purple-900/90 to-violet-700/90 flex items-center justify-between"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <KeyRound className="w-4 h-4 text-purple-300" />
                    <span>Change Password & Login</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/70" />
                </button>

                <div className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-emerald-800/90 to-teal-700/90 flex items-center justify-between">
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Lock className="w-4 h-4 text-emerald-300" />
                    <span>Private Account ({isPrivate ? 'Private' : 'Public'})</span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPrivate}
                    onClick={() => onUpdateSetting('priv_account_private', !isPrivate)}
                    className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                      isPrivate ? 'bg-emerald-400 justify-end' : 'bg-white/25 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenAccountSwitcher}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-800/90 to-orange-700/90 flex items-center justify-between"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Link2 className="w-4 h-4 text-amber-300" />
                    <span>Linked Accounts</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/70" />
                </button>
              </div>

              {/* PREFERENCES Section (Image 8 Cyan / Teal / Dark Cards + Color Swatches) */}
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold tracking-wider text-slate-300 uppercase px-1">PREFERENCES</p>

                <button
                  type="button"
                  onClick={() => setSelectedCategory('Feed, Stories & Highlights')}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-cyan-600/90 to-sky-600/90 flex items-center justify-between"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Bell className="w-4 h-4 text-white" />
                    <span>Notifications</span>
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-bold text-white/90">
                    ALL ON <ChevronRight className="w-4 h-4" />
                  </span>
                </button>

                {/* Color Theme Card with 4 Swatches (Image 8) */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-teal-500/90 to-cyan-500/90 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Palette className="w-4 h-4" />
                    <span>Color Theme</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {([
                      { id: 'ocean', color: 'bg-teal-400' },
                      { id: 'rose', color: 'bg-rose-400' },
                      { id: 'amber', color: 'bg-amber-400' },
                      { id: 'violet', color: 'bg-violet-600' },
                    ] as const).map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => onUpdateSetting('ui_mood_color', sw.id)}
                        className={`w-9 h-9 rounded-xl ${sw.color} border-2 transition-transform ${
                          moodColor === sw.id ? 'border-white scale-105' : 'border-white/40'
                        }`}
                        aria-label={sw.id}
                      />
                    ))}
                  </div>
                </div>

                {/* Dark Mode Card (Image 8) */}
                <div className="p-3.5 rounded-2xl bg-white/10 flex items-center justify-between">
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Moon className="w-4 h-4 text-slate-300" />
                    <span>Dark Mode</span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={darkMode}
                    onClick={() => onUpdateSetting('ui_dark_mode', !darkMode)}
                    className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                      darkMode ? 'bg-violet-500 justify-end' : 'bg-white/25 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow" />
                  </button>
                </div>

                {/* All 10 Feature Categories (Preserving ALL 500 settings!) */}
                {SETTING_CATEGORIES.map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const Icon = meta?.icon || Shield;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`w-full p-3.5 rounded-2xl bg-gradient-to-r ${meta?.cardBg || 'from-slate-800 to-slate-700'} flex items-center justify-between`}
                    >
                      <span className="flex items-center gap-3 text-sm font-semibold">
                        <Icon className="w-4 h-4 text-white/90" />
                        <span>{meta?.title || cat}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-white/70" />
                    </button>
                  );
                })}
              </div>

              {/* SUPPORT & ABOUT / MORE (Image 8) */}
              <div className="space-y-2 pt-1 pb-4">
                <p className="text-[11px] font-bold tracking-wider text-slate-300 uppercase px-1">SUPPORT & BACKUP</p>

                <button
                  type="button"
                  onClick={async () => {
                    await onCloudBackup();
                    setBackupFeedback('Cloud backup complete!');
                    setTimeout(() => setBackupFeedback(null), 2500);
                  }}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-cyan-800/90 to-teal-800/90 flex items-center justify-between"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <HelpCircle className="w-4 h-4 text-cyan-300" />
                    <span>{backupFeedback || 'Cloud Backup Sync'}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/70" />
                </button>

                <button
                  type="button"
                  onClick={onDownloadEncryptedBackup}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-blue-900/90 to-indigo-800/90 flex items-center justify-between"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Download className="w-4 h-4 text-blue-300" />
                    <span>Download Backup</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/70" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(APP_PERMISSIONS_STORAGE_KEY);
                    setPermFeedback('Permissions reset for next fresh start');
                    setTimeout(() => setPermFeedback(null), 2500);
                  }}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-900/80 to-yellow-800/80 flex items-center justify-between"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <RotateCcw className="w-4 h-4 text-amber-300" />
                    <span>{permFeedback || 'Reset App Permissions'}</span>
                  </span>
                  <FileText className="w-4 h-4 text-white/70" />
                </button>

                <button
                  type="button"
                  onClick={onSafeLogout}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-rose-900/90 to-red-800/90 flex items-center justify-between text-rose-200"
                >
                  <span className="flex items-center gap-3 text-sm font-bold">
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </span>
                  <Globe className="w-4 h-4 opacity-50" />
                </button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
