import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Heart,
  MessageCircle,
  Repeat2,
  Send,
  MoreVertical,
  Music2,
  Camera,
  Users,
  Swords,
  PictureInPicture2,
  ChevronUp,
  ChevronDown,
  Coins,
  X,
  Flame,
  Play,
  Pause,
} from 'lucide-react';
import { SocialPost, UserAccount, PiPMediaItem } from '../types';
import { MUSIC_LIBRARY } from '../data/musicLibrary';

interface ReelsAndWatchPartyViewProps {
  currentUser: UserAccount;
  reels: SocialPost[];
  autoScrollPace: string;
  onChangeAutoScrollPace: (pace: string) => void;
  onLike: (postId: string, forceLike?: boolean) => void;
  onComment: (postId: string, text: string) => void;
  onTip: (postId: string, amount: number) => void;
  onRemix: (reel: SocialPost) => void;
  onOpenCamera: () => void;
  onOpenUserProfile: (accountId: string) => void;
  onOpenPiP: (item: PiPMediaItem) => void;
}

interface WatchParticipant {
  handle: string;
  avatar: string;
}

export function ReelsAndWatchPartyView({
  currentUser,
  reels,
  autoScrollPace,
  onChangeAutoScrollPace,
  onLike,
  onComment,
  onTip,
  onRemix,
  onOpenCamera,
  onOpenUserProfile,
  onOpenPiP,
}: ReelsAndWatchPartyViewProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [autoProgress, setAutoProgress] = useState(0);
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [overlayMode, setOverlayMode] = useState<'none' | 'watch_party' | 'live_battle'>('none');

  // 4-Friend Watch Party WebSocket state
  const wsRef = useRef<WebSocket | null>(null);
  const [roomId, setRoomId] = useState('squad-room-1');
  const [partyJoined, setPartyJoined] = useState(false);
  const [partyParticipants, setPartyParticipants] = useState<WatchParticipant[]>([]);
  const [partyChat, setPartyChat] = useState<Array<{ id: string; handle: string; text: string; time: string }>>([]);
  const [partyReaction, setPartyReaction] = useState<string | null>(null);
  const [partyInput, setPartyInput] = useState('');

  // Live Battle WebSocket state
  const [battleState, setBattleState] = useState({
    leftHandle: '@aarav_films.01',
    rightHandle: '@meera_beats-99',
    leftScore: 1240,
    rightScore: 1310,
    viewers: 1,
    chat: [] as Array<{ id: string; handle: string; text: string }>,
  });
  const [battleChatInput, setBattleChatInput] = useState('');

  const activeReel = reels[currentIdx] || reels[0];
  const matchedTrack =
    MUSIC_LIBRARY.find((t) => activeReel?.musicTrack?.toLowerCase().includes(t.title.toLowerCase().split(' ')[0])) ||
    MUSIC_LIBRARY[currentIdx % MUSIC_LIBRARY.length];

  useEffect(() => {
    if (!playing || autoScrollPace === 'Off' || reels.length <= 1) {
      setAutoProgress(0);
      return;
    }
    const seconds = autoScrollPace.includes('5s') ? 5 : autoScrollPace.includes('8s') ? 8 : 12;
    const increment = 100 / (seconds * 10);
    const id = window.setInterval(() => {
      setAutoProgress((p) => {
        if (p + increment >= 100) {
          setCurrentIdx((idx) => (idx + 1) % reels.length);
          return 0;
        }
        return p + increment;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [autoScrollPace, playing, reels.length]);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ type: 'live_battle:join' }));
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'watch_party:state') {
          setPartyParticipants(data.participants || []);
          setPartyChat(data.chat || []);
          setPlaying(Boolean(data.playing));
          if (data.reelId) {
            const foundIdx = reels.findIndex((r) => r.id === data.reelId);
            if (foundIdx !== -1) setCurrentIdx(foundIdx);
          }
          if (data.reaction) {
            setPartyReaction(data.reaction);
            setTimeout(() => setPartyReaction(null), 1200);
          }
        } else if (data.type === 'live_battle:state') {
          setBattleState({
            leftHandle: data.leftHandle,
            rightHandle: data.rightHandle,
            leftScore: data.leftScore,
            rightScore: data.rightScore,
            viewers: data.viewers,
            chat: data.chat || [],
          });
        }
      } catch {
        // Ignore
      }
    };
    return () => ws.close();
  }, [reels]);

  const joinWatchParty = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'watch_party:join',
        roomId,
        reelId: activeReel?.id || 'reel_1',
        handle: currentUser.userId,
        avatar: currentUser.avatar,
      })
    );
    setPartyJoined(true);
  };

  const syncWatchParty = (patch: { reelId?: string; playing?: boolean; reaction?: string; chatText?: string }) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'watch_party:sync', handle: currentUser.userId, ...patch }));
  };

  const tapBattle = (side: 'left' | 'right', points = 15, chatText?: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'live_battle:tap', side, points, handle: currentUser.userId, chatText }));
  };

  if (!activeReel) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center text-sm text-slate-500">
        No reels yet.
      </div>
    );
  }

  const isLiked = activeReel.likedBy.includes(currentUser.accountId);
  const totalBattle = Math.max(1, battleState.leftScore + battleState.rightScore);
  const leftPct = Math.round((battleState.leftScore / totalBattle) * 100);

  return (
    <div className="pb-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Image 4 Exact Instagram Reels Screen */}
        <div className={overlayMode !== 'none' ? 'lg:col-span-7' : 'lg:col-span-10 lg:col-start-2'}>
          <motion.div
            key={activeReel.id}
            initial={{ opacity: 0.85, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative mx-auto w-full max-w-[420px] aspect-[9/16] rounded-3xl overflow-hidden bg-black shadow-2xl select-none"
            onDoubleClick={() => onLike(activeReel.id, true)}
            onClick={() => setPlaying((p) => !p)}
          >
            {activeReel.mediaType === 'video' ? (
              <video
                src={activeReel.mediaUrl}
                autoPlay={playing}
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={activeReel.mediaUrl}
                alt={activeReel.caption}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35 pointer-events-none" />

            {autoScrollPace !== 'Off' && (
              <div className="absolute top-0 inset-x-0 h-0.5 bg-white/25 z-20">
                <div className="h-full bg-white transition-all duration-100" style={{ width: `${autoProgress}%` }} />
              </div>
            )}

            {partyReaction && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: -30, scale: 1.4 }}
                className="absolute inset-0 flex items-center justify-center text-4xl pointer-events-none z-20"
              >
                {partyReaction}
              </motion.div>
            )}

            {/* Image 4 Top Bar: "Reels" + Camera icon */}
            <div
              className="absolute top-4 inset-x-4 flex items-center justify-between text-white z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xl font-extrabold font-display tracking-tight drop-shadow">Reels</span>
              <button
                type="button"
                onClick={onOpenCamera}
                className="w-9 h-9 rounded-full flex items-center justify-center drop-shadow"
                aria-label="Create Reel"
              >
                <Camera className="w-6 h-6" />
              </button>
            </div>

            {!playing && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-14 h-14 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white">
                  <Play className="w-6 h-6 fill-white ml-0.5" />
                </div>
              </div>
            )}

            {/* Image 4 Right Stack: Heart, Comment, Share, 3-dots, Vinyl Music Cover */}
            <div
              className="absolute right-3 bottom-5 flex flex-col items-center gap-4 text-white z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col gap-1 mb-1">
                <button
                  type="button"
                  onClick={() => {
                    const prev = (currentIdx - 1 + reels.length) % reels.length;
                    setCurrentIdx(prev);
                    if (partyJoined) syncWatchParty({ reelId: reels[prev]?.id });
                  }}
                  className="w-7 h-7 rounded-full bg-black/35 flex items-center justify-center"
                  aria-label="Previous Reel"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = (currentIdx + 1) % reels.length;
                    setCurrentIdx(next);
                    if (partyJoined) syncWatchParty({ reelId: reels[next]?.id });
                  }}
                  className="w-7 h-7 rounded-full bg-black/35 flex items-center justify-center"
                  aria-label="Next Reel"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onLike(activeReel.id)}
                className="flex flex-col items-center gap-0.5"
              >
                <Heart className={`w-7 h-7 drop-shadow ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span className="text-[11px] font-semibold font-mono-nums">{activeReel.likes.toLocaleString()}</span>
              </button>

              <button
                type="button"
                onClick={() => setCommentsOpen(true)}
                className="flex flex-col items-center gap-0.5"
              >
                <MessageCircle className="w-7 h-7 drop-shadow" />
                <span className="text-[11px] font-semibold font-mono-nums">{activeReel.comments.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({ title: activeReel.title || 'Reel', text: activeReel.caption }).catch(() => {});
                  }
                }}
                className="flex flex-col items-center gap-0.5"
              >
                <Send className="w-6 h-6 drop-shadow" />
                <span className="text-[11px] font-semibold">Share</span>
              </button>

              <button
                type="button"
                onClick={() => setMoreSheetOpen(true)}
                className="w-8 h-8 flex items-center justify-center"
                aria-label="More options"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {/* Spinning Music Vinyl Photo (Image 4 bottom-right) */}
              <div
                onClick={() => setOverlayMode((m) => (m === 'watch_party' ? 'none' : 'watch_party'))}
                className="w-9 h-9 rounded-lg border-2 border-white overflow-hidden cursor-pointer relative shadow-lg"
                title={matchedTrack.title}
              >
                <img
                  src={matchedTrack.cover}
                  alt={matchedTrack.title}
                  className="w-full h-full object-cover animate-spin"
                  style={{ animationDuration: '6s' }}
                />
              </div>
            </div>

            {/* Image 4 Bottom-Left: Avatar, @user_id, Red Follow button, Caption, Audio Track */}
            <div
              className="absolute bottom-5 left-4 right-16 text-white z-10 space-y-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenUserProfile(activeReel.accountId)}
                  className="flex items-center gap-2 min-w-0"
                >
                  <img
                    src={activeReel.authorAvatar}
                    alt={activeReel.authorName}
                    className="w-9 h-9 rounded-full object-cover border-2 border-white/80 shrink-0"
                  />
                  <span className="text-sm font-bold truncate font-mono-nums drop-shadow">{activeReel.authorHandle}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFollowingMap((m) => ({ ...m, [activeReel.accountId]: !m[activeReel.accountId] }))
                  }
                  className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${
                    followingMap[activeReel.accountId]
                      ? 'bg-white/25 text-white'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {followingMap[activeReel.accountId] ? 'Following' : 'Follow'}
                </button>
              </div>

              <p className="text-xs leading-snug line-clamp-2 text-white/95 drop-shadow">
                {activeReel.caption}{' '}
                {activeReel.hashtags.length > 0 && (
                  <span className="font-semibold">{activeReel.hashtags.slice(0, 2).join(' ')}</span>
                )}
              </p>

              <div className="flex items-center gap-1.5 text-xs text-white/90">
                <Music2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate font-medium">
                  {activeReel.musicTrack || `${matchedTrack.title} - ${matchedTrack.artist}`}
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Optional Watch Party / Live Battle Side Drawer */}
        {overlayMode === 'watch_party' && (
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold font-display">Watch Together (4 Friends)</h3>
                <p className="text-xs text-slate-500">{partyParticipants.length}/4 live</p>
              </div>
              <button type="button" onClick={() => setOverlayMode('none')} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="flex-1 h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono-nums"
              />
              <button type="button" onClick={joinWatchParty} className="h-9 px-3.5 rounded-xl accent-bg text-xs font-semibold">
                {partyJoined ? 'Joined' : 'Join'}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((i) => {
                const p = partyParticipants[i];
                return (
                  <div key={i} className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                    {p ? (
                      <>
                        <img src={p.avatar} alt={p.handle} className="w-8 h-8 rounded-full mx-auto object-cover" />
                        <p className="text-[10px] truncate mt-1 font-mono-nums">{p.handle}</p>
                      </>
                    ) : (
                      <p className="text-[10px] text-slate-400 py-3">Seat {i + 1}</p>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-1.5">
              {['🔥', '❤️', '😂', '👏', '🤯'].map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => syncWatchParty({ reaction: em })}
                  className="flex-1 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-base"
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="h-36 overflow-y-auto p-3 rounded-xl bg-slate-50 dark:bg-slate-950 space-y-1.5">
              {partyChat.map((m) => (
                <p key={m.id} className="text-xs">
                  <strong className="font-mono-nums">{m.handle}</strong> {m.text}
                </p>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!partyInput.trim()) return;
                if (!partyJoined) joinWatchParty();
                syncWatchParty({ chatText: partyInput.trim() });
                setPartyInput('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={partyInput}
                onChange={(e) => setPartyInput(e.target.value)}
                placeholder="Chat..."
                className="flex-1 h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button type="submit" className="h-9 px-3 rounded-xl accent-bg">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {overlayMode === 'live_battle' && (
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold font-display flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-500" />
                <span>Live Battle</span>
              </h3>
              <button type="button" onClick={() => setOverlayMode('none')} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono-nums font-bold">
                <span>{battleState.leftHandle} · {battleState.leftScore}</span>
                <span>{battleState.rightScore} · {battleState.rightHandle}</span>
              </div>
              <div className="h-2.5 rounded-full bg-rose-500 overflow-hidden">
                <div className="h-full bg-sky-500 transition-all" style={{ width: `${leftPct}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => tapBattle('left', 25)} className="h-10 rounded-xl bg-sky-600 text-white text-xs font-bold">
                Boost Left +25
              </button>
              <button type="button" onClick={() => tapBattle('right', 25)} className="h-10 rounded-xl bg-rose-600 text-white text-xs font-bold">
                Boost Right +25
              </button>
            </div>
            <div className="h-32 overflow-y-auto p-3 rounded-xl bg-slate-50 dark:bg-slate-950 space-y-1">
              {battleState.chat.map((c) => (
                <p key={c.id} className="text-xs">
                  <strong className="font-mono-nums">{c.handle}</strong> {c.text}
                </p>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!battleChatInput.trim()) return;
                tapBattle('left', 5, battleChatInput.trim());
                setBattleChatInput('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={battleChatInput}
                onChange={(e) => setBattleChatInput(e.target.value)}
                placeholder="Say something..."
                className="flex-1 h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <button type="submit" className="h-9 px-3 rounded-xl accent-bg">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* More Options Bottom Sheet (Remix, Watch Party, Live Battle, PiP, Tip, Pace) */}
      {moreSheetOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" onClick={() => setMoreSheetOpen(false)}>
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-4 space-y-1.5" onClick={(e) => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-2" />
            <button
              type="button"
              onClick={() => {
                onRemix(activeReel);
                setMoreSheetOpen(false);
              }}
              className="w-full h-11 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 text-sm font-semibold"
            >
              <Repeat2 className="w-4 h-4" />
              <span>Remix this Reel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOverlayMode('watch_party');
                setMoreSheetOpen(false);
              }}
              className="w-full h-11 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 text-sm font-semibold"
            >
              <Users className="w-4 h-4" />
              <span>Watch with 4 Friends</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOverlayMode('live_battle');
                setMoreSheetOpen(false);
              }}
              className="w-full h-11 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 text-sm font-semibold"
            >
              <Swords className="w-4 h-4" />
              <span>Live Stream Battle</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenPiP({
                  id: activeReel.id,
                  title: activeReel.title || activeReel.caption,
                  authorHandle: activeReel.authorHandle,
                  mediaUrl: activeReel.mediaUrl,
                  mediaType: activeReel.mediaType,
                  kind: 'reel',
                });
                setMoreSheetOpen(false);
              }}
              className="w-full h-11 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 text-sm font-semibold"
            >
              <PictureInPicture2 className="w-4 h-4" />
              <span>PiP Mini Player</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onTip(activeReel.id, 50);
                setMoreSheetOpen(false);
              }}
              className="w-full h-11 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 text-sm font-semibold"
            >
              <Coins className="w-4 h-4" />
              <span>Tip Creator ₹50</span>
            </button>
            <div className="flex items-center justify-between px-4 py-2 text-xs">
              <span className="font-semibold">Auto Scroll Pace</span>
              <select
                value={autoScrollPace}
                onChange={(e) => onChangeAutoScrollPace(e.target.value)}
                className="h-8 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 font-medium"
              >
                <option value="Off">Off</option>
                <option value="Slow (12s)">Slow</option>
                <option value="Normal (8s)">Normal</option>
                <option value="Fast (5s)">Fast</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setPlaying((p) => !p);
                setMoreSheetOpen(false);
              }}
              className="w-full h-11 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 text-sm font-semibold"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{playing ? 'Pause Reel' : 'Resume Reel'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Comments Drawer */}
      {commentsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" onClick={() => setCommentsOpen(false)}>
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Comments</h4>
              <button type="button" onClick={() => setCommentsOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2.5">
              {activeReel.comments.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No comments yet.</p>
              ) : (
                activeReel.comments.map((c) => (
                  <div key={c.id} className="text-xs">
                    <span className="font-bold font-mono-nums mr-1.5">{c.authorHandle}</span>
                    <span>{c.text}</span>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentInput.trim()) return;
                onComment(activeReel.id, commentInput.trim());
                setCommentInput('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs"
              />
              <button type="submit" className="h-10 px-4 rounded-xl accent-bg text-xs font-semibold">
                Post
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
