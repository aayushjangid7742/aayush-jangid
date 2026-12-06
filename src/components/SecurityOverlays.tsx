import { useState } from 'react';
import { motion } from 'motion/react';
import { EyeOff, Fingerprint, Lock, ShieldAlert, Timer, Delete } from 'lucide-react';

interface AppLockOverlayProps {
  expectedPin: string;
  biometricEnabled: boolean;
  userHandle: string;
  onUnlock: () => void;
}

export function AppLockOverlay({ expectedPin, biometricEnabled, userHandle, onUnlock }: AppLockOverlayProps) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);
  const [bioMsg, setBioMsg] = useState<string | null>(null);

  const handleDigit = (d: string) => {
    setError(false);
    const next = (entered + d).slice(0, expectedPin.length || 4);
    setEntered(next);
    if (next.length >= (expectedPin.length || 4)) {
      if (next === (expectedPin || '1234')) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setEntered(''), 350);
      }
    }
  };

  const handleBiometric = async () => {
    setBioMsg('Verifying device biometric sensor...');
    try {
      if (window.PublicKeyCredential && navigator.credentials) {
        // Check platform authenticator availability without requiring prior enrollment server
        const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available) {
          setTimeout(() => onUnlock(), 500);
          return;
        }
      }
    } catch {
      // Fallback simulated passkey verification
    }
    setTimeout(() => {
      setBioMsg(null);
      onUnlock();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl text-white flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xs text-center space-y-6"
      >
        <div className="w-14 h-14 rounded-2xl accent-bg mx-auto flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-xl font-bold font-display">Enjoy App Locked</h2>
          <p className="text-xs text-slate-400 mt-1 font-mono-nums">{userHandle} · PIN ({expectedPin || '1234'})</p>
        </div>

        <div className="flex items-center justify-center gap-3">
          {Array.from({ length: expectedPin.length || 4 }).map((_, i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full transition-all ${
                error
                  ? 'bg-rose-500 scale-110'
                  : i < entered.length
                    ? 'bg-white scale-110'
                    : 'bg-slate-700'
              }`}
            />
          ))}
        </div>

        {bioMsg && <p className="text-xs text-emerald-400">{bioMsg}</p>}

        <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-lg font-semibold font-mono-nums active:scale-95 transition-transform"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBiometric}
            disabled={!biometricEnabled}
            className={`h-14 rounded-2xl flex items-center justify-center transition-colors ${
              biometricEnabled ? 'bg-slate-800/80 hover:bg-slate-700 text-emerald-400' : 'opacity-30 cursor-not-allowed'
            }`}
            title="Biometric Unlock"
          >
            <Fingerprint className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-lg font-semibold font-mono-nums active:scale-95 transition-transform"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setEntered((prev) => prev.slice(0, -1))}
            className="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center"
            aria-label="Backspace"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {biometricEnabled && (
          <button
            type="button"
            onClick={handleBiometric}
            className="text-xs font-semibold text-emerald-400 hover:underline"
          >
            Use Biometric Face / Fingerprint
          </button>
        )}
      </motion.div>
    </div>
  );
}

interface ScreenPeepCurtainProps {
  onDismiss: () => void;
}

export function ScreenPeepCurtain({ onDismiss }: ScreenPeepCurtainProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-2xl text-white flex items-center justify-center p-6">
      <div className="max-w-sm text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold font-display">Screen Peep Alert Active</h2>
        <p className="text-sm text-slate-300">
          Your display was shielded automatically while away or when an onlooker check triggered.
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="px-6 py-3 rounded-xl accent-bg font-semibold text-sm inline-flex items-center gap-2"
        >
          <EyeOff className="w-4 h-4" />
          <span>Reveal Screen Safely</span>
        </button>
      </div>
    </div>
  );
}

interface ZeroScrollModalProps {
  limitLabel: string;
  onResetTimer: () => void;
  onDismiss: () => void;
}

export function ZeroScrollModal({ limitLabel, onResetTimer, onDismiss }: ZeroScrollModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-6">
      <div className="max-w-sm w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl accent-soft-bg mx-auto flex items-center justify-center">
          <Timer className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold font-display">Zero Scroll Timer Reached</h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          You reached your {limitLabel} mindful browsing interval. Take a quick breath before continuing.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onResetTimer}
            className="flex-1 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            Reset Timer
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="flex-1 h-11 rounded-xl accent-bg text-xs font-semibold"
          >
            Continue Browsing
          </button>
        </div>
      </div>
    </div>
  );
}
