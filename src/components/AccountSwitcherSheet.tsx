import { motion } from 'motion/react';
import { CheckCircle2, Plus, UserPlus } from 'lucide-react';
import { DirectoryUser, UserAccount } from '../types';

interface AccountSwitcherSheetProps {
  currentUser: UserAccount;
  accounts: DirectoryUser[];
  onSwitchAccount: (handle: string) => void;
  onAddNewAccount: () => void;
  onClose: () => void;
}

export function AccountSwitcherSheet({
  currentUser,
  accounts,
  onSwitchAccount,
  onAddNewAccount,
  onClose,
}: AccountSwitcherSheetProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800"
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" />

        <div className="space-y-1 max-h-[45vh] overflow-y-auto">
          {accounts.map((acc) => {
            const isActive = acc.accountId === currentUser.accountId;
            return (
              <button
                key={acc.accountId}
                type="button"
                onClick={() => {
                  if (!isActive) onSwitchAccount(acc.userId);
                  onClose();
                }}
                className="w-full p-2.5 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={acc.avatar}
                    alt={acc.displayName}
                    className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <div className="text-left min-w-0">
                    <p className="text-sm font-bold font-mono-nums truncate">{acc.userId}</p>
                    <p className="text-xs text-slate-500 truncate">{acc.displayName}</p>
                  </div>
                </div>
                {isActive && <CheckCircle2 className="w-5 h-5 accent-text shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddNewAccount();
            }}
            className="w-full p-2.5 rounded-2xl flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <div className="w-12 h-12 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold">Add Enjoy account</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onAddNewAccount();
            }}
            className="w-full h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create new account</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
