import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Search, X, Bell, Maximize2, Play, Film } from 'lucide-react';
import { PiPMediaItem, SocialPost } from '../types';

interface InstantSearchModalProps {
  posts: SocialPost[];
  onClose: () => void;
  onJumpToTab: (tab: 'home' | 'reel') => void;
  onOpenUserProfile: (accountId: string) => void;
}

export function InstantSearchModal({
  posts,
  onClose,
  onJumpToTab,
  onOpenUserProfile,
}: InstantSearchModalProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'accounts' | 'reels' | 'videos'>('all');
  const [users, setUsers] = useState<Array<{ accountId: string; userId: string; displayName: string; avatar: string }>>([]);
  const [matchedPosts, setMatchedPosts] = useState<SocialPost[]>([]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setUsers([]);
      setMatchedPosts([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setUsers(data.users || []);
          setMatchedPosts(data.posts || []);
        }
      } catch {
        // Ignore
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [query]);

  const exploreItems = posts.filter((p) => p.kind !== 'story').slice(0, 9);
  const filteredResults = matchedPosts.filter((p) => {
    if (filter === 'reels') return p.kind === 'reel';
    if (filter === 'videos') return p.kind === 'video';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-start justify-center p-2 sm:p-4 pt-6 sm:pt-12">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl"
      >
        {/* Clean Instagram/YouTube Search Bar */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <Search className="w-4 h-4 text-slate-400 ml-2 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="flex-1 h-10 bg-transparent text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Instagram / YouTube Filter Tabs */}
        <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex gap-2">
          {(['all', 'accounts', 'reels', 'videos'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                filter === tab ? 'accent-bg' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4 space-y-4">
          {!query.trim() ? (
            /* Instagram Explore Grid */
            <div className="grid grid-cols-3 gap-1.5">
              {exploreItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onJumpToTab(item.kind === 'reel' ? 'reel' : 'home');
                    onClose();
                  }}
                  className="relative aspect-square rounded-lg overflow-hidden bg-slate-900 group"
                >
                  <img src={item.mediaUrl} alt={item.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  {item.kind === 'reel' && <Film className="w-4 h-4 text-white absolute top-2 right-2 drop-shadow" />}
                  {item.kind === 'video' && <Play className="w-4 h-4 text-white fill-white absolute top-2 right-2 drop-shadow" />}
                </button>
              ))}
            </div>
          ) : (
            <>
              {(filter === 'all' || filter === 'accounts') && users.length > 0 && (
                <div className="space-y-2">
                  {users.map((u) => (
                    <button
                      key={u.accountId}
                      type="button"
                      onClick={() => {
                        onOpenUserProfile(u.accountId);
                        onClose();
                      }}
                      className="w-full text-left flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <img src={u.avatar} alt={u.displayName} className="w-10 h-10 rounded-full object-cover" />
                      <div>
                        <p className="text-sm font-bold">{u.displayName}</p>
                        <p className="text-xs font-mono-nums text-slate-500">{u.userId}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {filter !== 'accounts' && filteredResults.length > 0 && (
                <div className="space-y-2">
                  {filteredResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onJumpToTab(p.kind === 'reel' ? 'reel' : 'home');
                        onClose();
                      }}
                      className="w-full text-left flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <img src={p.mediaUrl} alt={p.caption} className="w-16 h-11 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{p.title || p.caption}</p>
                        <p className="text-[11px] text-slate-500 font-mono-nums">{p.authorHandle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {users.length === 0 && filteredResults.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">No results found.</p>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

interface NotificationsDrawerProps {
  onClose: () => void;
  onOpenWatchParty: () => void;
}

export function NotificationsDrawer({ onClose, onOpenWatchParty }: NotificationsDrawerProps) {
  const items = [
    { id: 'n1', text: '@meera_beats-99 liked your reel', time: '2m', action: 'View' },
    { id: 'n2', text: '@aarav_films.01 started a Live Watch Party', time: '14m', action: 'Join' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="w-full max-w-sm bg-white dark:bg-slate-900 h-full border-l border-slate-200 dark:border-slate-800 p-5 flex flex-col"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold font-display flex items-center gap-2">
            <Bell className="w-4 h-4 accent-text" />
            <span>Notifications</span>
          </h3>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 mt-2">
          {items.map((n) => (
            <div key={n.id} className="py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs">{n.text}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{n.time}</p>
              </div>
              {n.action && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWatchParty();
                  }}
                  className="px-3 py-1.5 rounded-lg accent-bg text-xs font-semibold shrink-0"
                >
                  {n.action}
                </button>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

interface PiPMiniPlayerProps {
  item: PiPMediaItem;
  onExpand: () => void;
  onClose: () => void;
}

export function PiPMiniPlayer({ item, onExpand, onClose }: PiPMiniPlayerProps) {
  return (
    <motion.div
      drag
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed bottom-20 right-4 z-40 w-52 rounded-2xl overflow-hidden bg-slate-950 border border-slate-700 shadow-2xl cursor-grab active:cursor-grabbing"
    >
      <div className="relative aspect-video">
        {item.mediaType === 'video' ? (
          <video src={item.mediaUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" />
        ) : (
          <img src={item.mediaUrl} alt={item.title} className="w-full h-full object-cover" />
        )}
        <div className="absolute top-1.5 right-1.5 flex gap-1">
          <button
            type="button"
            onClick={onExpand}
            className="w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center"
            title="Expand"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center"
            title="Close"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
      <div className="p-2 text-white">
        <p className="text-[11px] font-semibold truncate">{item.title}</p>
        <p className="text-[10px] text-slate-400 font-mono-nums truncate">{item.authorHandle}</p>
      </div>
    </motion.div>
  );
}
