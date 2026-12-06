import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  MessageCircle,
  Share2,
  Coins,
  Download,
  Pin,
  PictureInPicture2,
  Clapperboard,
  MoreVertical,
  Check,
  Send,
  Sparkles,
} from 'lucide-react';
import { SocialPost, UserAccount, PiPMediaItem } from '../types';
import { StoryBarAndViewer } from './StoryBarAndViewer';

interface HomeFeedViewProps {
  currentUser: UserAccount;
  posts: SocialPost[];
  offlineIds: string[];
  dataSaverMode: boolean;
  storyMusicSync: boolean;
  onOpenCameraSwipe: () => void;
  onOpenCreate: (kind: 'story' | 'post' | 'reel' | 'video') => void;
  onOpenReelsTab: () => void;
  onOpenUserProfile: (accountId: string) => void;
  onLike: (postId: string, forceLike?: boolean) => void;
  onComment: (postId: string, text: string) => void;
  onVote: (postId: string, optionId: string) => void;
  onTip: (postId: string, amount: number) => void;
  onToggleOffline: (post: SocialPost) => void;
  onTogglePin: (postId: string) => void;
  onSaveHighlight: (story: SocialPost) => void;
  onOpenPiP: (item: PiPMediaItem) => void;
}

export function HomeFeedView({
  currentUser,
  posts,
  offlineIds,
  dataSaverMode,
  storyMusicSync,
  onOpenCameraSwipe,
  onOpenCreate,
  onOpenReelsTab,
  onOpenUserProfile,
  onLike,
  onComment,
  onVote,
  onTip,
  onToggleOffline,
  onTogglePin,
  onSaveHighlight,
  onOpenPiP,
}: HomeFeedViewProps) {
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const [tipModalPost, setTipModalPost] = useState<SocialPost | null>(null);
  const [votedQuizMap, setVotedQuizMap] = useState<Record<string, string>>({});

  const touchStartX = useRef<number | null>(null);

  const stories = posts.filter((p) => p.kind === 'story');
  const reelsList = posts.filter((p) => p.kind === 'reel');
  const longVideos = posts.filter((p) => p.kind === 'video');
  const topPosts = posts.filter((p) => p.kind === 'post');

  const leadVideo = longVideos[0];
  const remainingVideosAndPosts = [...longVideos.slice(1), ...topPosts];

  const handleDoubleTap = (postId: string) => {
    setHeartBurstId(postId);
    onLike(postId, true);
    setTimeout(() => setHeartBurstId(null), 650);
  };

  const renderVideoOrPostCard = (post: SocialPost) => {
    const isLiked = post.likedBy.includes(currentUser.accountId);
    const isSavedOffline = offlineIds.includes(post.id);
    const isPinned = currentUser.pinnedIds.includes(post.id);
    const isVideo = post.kind === 'video';

    return (
      <article
        key={post.id}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs"
      >
        {/* Media Frame */}
        <div
          className="relative bg-slate-950 select-none cursor-pointer"
          onDoubleClick={() => handleDoubleTap(post.id)}
        >
          {post.mediaType === 'video' ? (
            <video src={post.mediaUrl} controls playsInline className="w-full aspect-video object-cover" />
          ) : (
            <img
              src={post.mediaUrl}
              alt={post.title || post.caption}
              referrerPolicy="no-referrer"
              className={`w-full ${isVideo ? 'aspect-video' : 'max-h-[420px]'} object-cover ${
                dataSaverMode ? 'blur-[0.4px] contrast-95' : ''
              }`}
            />
          )}

          {isVideo && post.durationSec && (
            <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/80 text-white text-xs font-semibold font-mono-nums">
              {Math.floor(post.durationSec / 60)}:{String(post.durationSec % 60).padStart(2, '0')}
            </span>
          )}

          <AnimatePresence>
            {heartBurstId === post.id && (
              <motion.div
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1.25 }}
                exit={{ opacity: 0, scale: 1.6 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <Heart className="w-24 h-24 fill-rose-500 text-rose-500 drop-shadow-2xl" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* YouTube / Enjoy Card Footer Info */}
        <div className="p-3.5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onOpenUserProfile(post.accountId)}
              className="shrink-0 mt-0.5"
            >
              <img
                src={post.authorAvatar}
                alt={post.authorName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            </button>
            <div className="min-w-0 space-y-0.5">
              <h3 className="text-sm sm:text-base font-bold font-display leading-snug line-clamp-2">
                {post.title || post.caption}
              </h3>
              <button
                type="button"
                onClick={() => onOpenUserProfile(post.accountId)}
                className="text-xs text-slate-500 dark:text-slate-400 hover:underline text-left block truncate"
              >
                {post.authorName} · {post.likes.toLocaleString()} views · {post.authorHandle}
              </button>
              {post.title && post.caption && (
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 pt-0.5">{post.caption}</p>
              )}
              {post.hashtags.length > 0 && (
                <p className="text-xs accent-text font-medium">{post.hashtags.join(' ')}</p>
              )}
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuPostId(menuPostId === post.id ? null : post.id)}
              className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
              aria-label="More options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuPostId === post.id && (
              <div className="absolute right-0 top-9 z-20 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-1.5 text-xs space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onToggleOffline(post);
                    setMenuPostId(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-left"
                >
                  {isSavedOffline ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{isSavedOffline ? 'Saved Offline' : 'Save Offline'}</span>
                </button>
                {isVideo && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPiP({
                        id: post.id,
                        title: post.title || post.caption,
                        authorHandle: post.authorHandle,
                        mediaUrl: post.mediaUrl,
                        mediaType: post.mediaType,
                        kind: 'video',
                      });
                      setMenuPostId(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-left"
                  >
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                    <span>PiP Mini Player</span>
                  </button>
                )}
                {post.accountId === currentUser.accountId && (
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePin(post.id);
                      setMenuPostId(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-left"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>{isPinned ? 'Unpin' : 'Pin to Profile'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Poll or Quiz */}
        {(post.poll || post.quiz) && (
          <div className="px-3.5 pb-3 space-y-2">
            {post.poll && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2">
                <p className="text-xs font-bold">{post.poll.question}</p>
                <div className="space-y-1.5">
                  {post.poll.options.map((opt) => {
                    const total = post.poll!.options.reduce((a, b) => a + b.votes, 0) || 1;
                    const pct = Math.round((opt.votes / total) * 100);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onVote(post.id, opt.id)}
                        className="w-full relative overflow-hidden rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-left text-xs flex items-center justify-between"
                      >
                        <span className="absolute inset-y-0 left-0 accent-soft-bg" style={{ width: `${pct}%` }} />
                        <span className="relative z-10 font-medium">{opt.label}</span>
                        <span className="relative z-10 font-mono-nums font-semibold">{pct}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {post.quiz && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 accent-text" />
                  <span>{post.quiz.question}</span>
                </p>
                <div className="space-y-1.5">
                  {post.quiz.options.map((opt) => {
                    const selected = votedQuizMap[post.id] === opt.id;
                    const revealed = Boolean(votedQuizMap[post.id]);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setVotedQuizMap((m) => ({ ...m, [post.id]: opt.id }));
                          onVote(post.id, opt.id);
                        }}
                        className={`w-full rounded-lg border px-3 py-2 text-left text-xs flex items-center justify-between ${
                          revealed && opt.isCorrect
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                            : selected && !opt.isCorrect
                              ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <span className="font-medium">{opt.label}</span>
                        <span className="font-mono-nums text-[11px]">{opt.votes}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Compact Action Strip */}
        <div className="px-3.5 py-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onLike(post.id)}
              className={`h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                isLiked ? 'text-rose-600' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span className="font-mono-nums">{post.likes.toLocaleString()}</span>
            </button>
            <button
              type="button"
              onClick={() => setOpenCommentsId(openCommentsId === post.id ? null : post.id)}
              className="h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="font-mono-nums">{post.comments.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: post.title || 'Enjoy', text: post.caption }).catch(() => {});
                }
              }}
              className="h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Share2 className="w-4 h-4" />
              <span className="font-mono-nums">{post.shares}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setTipModalPost(post)}
            className="h-8 px-2.5 rounded-xl accent-soft-bg text-xs font-semibold flex items-center gap-1"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>₹{post.tips}</span>
          </button>
        </div>

        {/* Comments */}
        {openCommentsId === post.id && (
          <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 bg-slate-50/70 dark:bg-slate-900/60">
            {post.comments.map((c) => (
              <div key={c.id} className="text-xs flex items-start gap-2">
                <span className="font-semibold font-mono-nums shrink-0">{c.authorHandle}</span>
                <span className="text-slate-700 dark:text-slate-300">{c.text}</span>
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                onComment(post.id, commentText.trim());
                setCommentText('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button type="submit" className="h-9 px-3 rounded-xl accent-bg flex items-center justify-center">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </article>
    );
  };

  return (
    <div
      className="space-y-4 pb-4"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX.current;
        if (deltaX > 90) {
          onOpenCameraSwipe();
        }
        touchStartX.current = null;
      }}
    >
      {/* 1. Stories Row */}
      <StoryBarAndViewer
        stories={stories}
        currentUser={currentUser}
        storyMusicSyncEnabled={storyMusicSync}
        onAddStory={() => onOpenCreate('story')}
        onVote={onVote}
        onSaveHighlight={onSaveHighlight}
      />

      {/* 2. Featured Video Card (Image 9 Top Card) */}
      {leadVideo && renderVideoOrPostCard(leadVideo)}

      {/* 3. Reels Shelf (Image 9 3-column Reels strip) */}
      {reelsList.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold font-display">Reels</h2>
              <Clapperboard className="w-4 h-4 text-slate-800 dark:text-slate-200" />
            </div>
            <button
              type="button"
              onClick={onOpenReelsTab}
              className="text-xs font-semibold accent-text hover:underline"
            >
              See all
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {reelsList.slice(0, 3).map((reel) => (
              <div
                key={reel.id}
                onClick={onOpenReelsTab}
                className="relative rounded-2xl overflow-hidden aspect-[9/14] cursor-pointer group bg-slate-900"
              >
                <img
                  src={reel.mediaUrl}
                  alt={reel.title || reel.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
                <MoreVertical className="w-3.5 h-3.5 text-white/90 absolute top-2 right-1.5" />
                <div className="absolute bottom-2 left-2 right-2 text-white">
                  <p className="text-[11px] font-bold font-mono-nums">{reel.likes.toLocaleString()} views</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Remaining Feed Posts & Videos */}
      <div className="space-y-4">
        {remainingVideosAndPosts.map((post) => renderVideoOrPostCard(post))}
      </div>

      {/* Tip Modal */}
      {tipModalPost && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setTipModalPost(null)}>
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-display">Tip {tipModalPost.authorHandle}</h3>
              <button type="button" onClick={() => setTipModalPost(null)} className="text-xs text-slate-500">
                Close
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[50, 100, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    onTip(tipModalPost.id, amt);
                    setTipModalPost(null);
                  }}
                  className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 font-bold font-mono-nums text-sm"
                >
                  ₹{amt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
