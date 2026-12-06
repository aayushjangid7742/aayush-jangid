import { useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Mic, Bell, HardDrive } from 'lucide-react';
import { DynamicBrandIcon } from './DynamicBrandIcon';

export const APP_PERMISSIONS_STORAGE_KEY = 'enjoy_app_permissions_v1';

export interface SavedAppPermissions {
  prompted: boolean;
  camera: boolean;
  microphone: boolean;
  storage: boolean;
  notifications: boolean;
}

export function getSavedAppPermissions(): SavedAppPermissions | null {
  try {
    const raw = localStorage.getItem(APP_PERMISSIONS_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedAppPermissions;
  } catch {
    return null;
  }
}

interface PermissionsOnboardingModalProps {
  onComplete: (granted: SavedAppPermissions) => void;
}

export function PermissionsOnboardingModal({ onComplete }: PermissionsOnboardingModalProps) {
  const [requesting, setRequesting] = useState(false);

  const persistAndClose = (perms: SavedAppPermissions) => {
    try {
      localStorage.setItem(APP_PERMISSIONS_STORAGE_KEY, JSON.stringify(perms));
    } catch {
      // Ignore storage quota errors
    }
    onComplete(perms);
  };

  // Requests Camera & Microphone ONCE per fresh install/app data wipe
  const handleAllow = async () => {
    setRequesting(true);
    let camOk = false;
    let micOk = false;
    let notifOk = false;

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }).catch(() => null);
        if (stream) {
          camOk = stream.getVideoTracks().length > 0;
          micOk = stream.getAudioTracks().length > 0;
          stream.getTracks().forEach((t) => t.stop());
        }
      }
      if ('Notification' in window && Notification.permission === 'default') {
        const res = await Notification.requestPermission().catch(() => 'default');
        notifOk = res === 'granted';
      } else if ('Notification' in window) {
        notifOk = Notification.permission === 'granted';
      }
    } finally {
      setRequesting(false);
      persistAndClose({
        prompted: true,
        camera: camOk,
        microphone: micOk,
        storage: true,
        notifications: notifOk,
      });
    }
  };

  const handleNotNow = () => {
    persistAndClose({
      prompted: true,
      camera: false,
      microphone: false,
      storage: true,
      notifications: false,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
      >
        {/* Instagram-Style Permission Header Illustration */}
        <div className="pt-8 pb-5 px-6 text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 via-purple-500 to-pink-500 flex items-center justify-center text-white shadow-md">
              <Camera className="w-7 h-7" />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white shadow-md">
              <Mic className="w-7 h-7" />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <DynamicBrandIcon iconId="prism" size={24} />
            <span className="text-base font-extrabold font-display">Enjoy</span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg font-bold font-display leading-snug">
              Allow Enjoy to access your camera and microphone
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Asked once on setup so you can shoot Reels, Stories, and voice messages smoothly.
            </p>
          </div>
        </div>

        {/* Clean Instagram Permission Bullet List */}
        <div className="px-6 pb-4 space-y-3 text-xs">
          <div className="flex items-center gap-3">
            <Camera className="w-4 h-4 text-sky-500 shrink-0" />
            <span className="text-slate-700 dark:text-slate-300">Take photos, Stories, and Reels</span>
          </div>
          <div className="flex items-center gap-3">
            <Mic className="w-4 h-4 text-pink-500 shrink-0" />
            <span className="text-slate-700 dark:text-slate-300">Record audio, voice notes, and calls</span>
          </div>
          <div className="flex items-center gap-3">
            <HardDrive className="w-4 h-4 text-purple-500 shrink-0" />
            <span className="text-slate-700 dark:text-slate-300">Save media and offline downloads</span>
          </div>
          <div className="flex items-center gap-3">
            <Bell className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-slate-700 dark:text-slate-300">Get notifications for messages and likes</span>
          </div>
        </div>

        {/* Instagram Style Bottom Action Buttons */}
        <div className="px-6 pb-6 pt-2 space-y-2">
          <button
            type="button"
            disabled={requesting}
            onClick={handleAllow}
            className="w-full h-11 rounded-xl bg-[#0095f6] hover:bg-[#0086dd] text-white text-sm font-bold transition-colors disabled:opacity-60"
          >
            {requesting ? 'Allowing...' : 'Continue'}
          </button>
          <button
            type="button"
            disabled={requesting}
            onClick={handleNotNow}
            className="w-full h-10 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Not now
          </button>
        </div>
      </motion.div>
    </div>
  );
}
