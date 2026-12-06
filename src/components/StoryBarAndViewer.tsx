import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookmarkPlus, Music2, Plus, Sparkles, Volume2, VolumeX, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { SocialPost, UserAccount } from '../types';

interface StoryBarAndViewerProps {
  stories: SocialPost[];
  currentUser: UserAccount;
  storyMusicSyncEnabled: boolean;
  onAddStory: () => void;
  onVote: (postId: string, optionId: string) => void;
  onSaveHighlight: (story: SocialPost) => void;
}

export function StoryBarAndViewer({
  stories,
  currentUser,
  storyMusicSyncEnabled,
  onAddStory,
  onVote,
  onSaveHighlight,
}: StoryBarAndViewerProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(true);
  const [beatPulse, setBeatPulse] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const activeStory = activeIndex !== null ? stories[activeIndex] : null;

  // Story timer + optional Web Audio Story Music Sync beat
  useEffect(() => {
    if (activeIndex === null || !activeStory) {
      setProgress(0);
      return;
    }

    let beatInterval: number | undefined;
    if (storyMusicSyncEnabled && musicPlaying && activeStory.musicTrack) {
      try {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          const ctx = new AudioContextClass();
          audioCtxRef.current = ctx;
          beatInterval = window.setInterval(() => {
            setBeatPulse((p) => !p);
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(140, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.14);
            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.19);
          }, 500);
        }
      } catch {
        // Ignore audio context blocked
      }
    }

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (activeIndex + 1 < stories.length) {
            setActiveIndex(activeIndex + 1);
            return 0;
          }
          setActiveIndex(null);
          return 0;
        }
        return prev + 2;
      });
    }, 120);

    return () => {
      window.clearInterval(timer);
      if (beatInterval) window.clearInterval(beatInterval);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [activeIndex, activeStory, musicPlaying, storyMusicSyncEnabled, stories.length]);

  return (
    <>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3 py-3">
        <div className="flex items-center gap-3.5 overflow-x-auto no-scrollbar">
          {/* Add Story Button */}
          <button
            type="button"
            onClick={onAddStory}
            className="flex flex-col items-center gap-1.5 shrink-0 min-w-[66px]"
          >
            <div className="relative w-16 h-16 rounded-full p-0.5 flex items-center justify-center">
              <img
                src={currentUser.avatar}
                alt={currentUser.displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
              <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#0095f6] text-white flex items-center justify-center border-2 border-white dark:border-slate-900">
                <Plus className="w-3 h-3 stroke-[3]" />
              </span>
            </div>
            <span className="text-[11px] font-medium truncate max-w-[70px]">Your Story</span>
          </button>

          {/* Active 24h Stories */}
          {stories.map((story, idx) => {
            const isCloseFriends = story.visibility === 'close_friends';
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setProgress(0);
                }}
                className="flex flex-col items-center gap-1.5 shrink-0 min-w-[68px] group"
              >
                <div
                  className={`w-16 h-16 rounded-full p-[2.5px] transition-transform group-hover:scale-105 ${
                    isCloseFriends
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-tr from-amber-500 via-rose-500 to-sky-500'
                  }`}
                >
                  <div className="w-full h-full rounded-full p-0.5 bg-white dark:bg-slate-900">
                    <img
                      src={story.authorAvatar}
                      alt={story.authorName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                </div>
                <span className="text-[11px] font-medium truncate max-w-[72px]">
                  {story.authorHandle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spring-Animated Story Viewer Modal */}
      <AnimatePresence>
        {activeStory && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-2 sm:p-6"
          >
            <div className="relative w-full max-w-md h-[88vh] max-h-[780px] rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl flex flex-col">
              {/* Media Background */}
              <img
                src={activeStory.mediaUrl}
                alt={activeStory.caption}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 ${
                  beatPulse && storyMusicSyncEnabled ? 'scale-[1.03]' : 'scale-100'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/70" />

              {/* Progress Bars + Header */}
              <div className="relative z-10 p-4 space-y-3">
                <div className="flex gap-1">
                  {stories.map((s, i) => (
                    <div key={s.id} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                      <div
                        className="h-full bg-white transition-all duration-100"
                        style={{
                          width: i < activeIndex ? '100%' : i === activeIndex ? `${progress}%` : '0%',
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 text-white">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={activeStory.authorAvatar}
                      alt={activeStory.authorName}
                      className="w-9 h-9 rounded-full object-cover border border-white/40"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate font-mono-nums">{activeStory.authorHandle}</p>
                      <p className="text-[11px] text-white/75 truncate">
                        {activeStory.visibility === 'close_friends' ? 'Close Friends Story' : '24h Story'}
                        {activeStory.musicTrack ? ` · ${activeStory.musicTrack}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeStory.musicTrack && (
                      <button
                        type="button"
                        onClick={() => setMusicPlaying((m) => !m)}
                        className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                        title="Toggle Story Music Sync"
                      >
                        {musicPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSaveHighlight(activeStory)}
                      className="h-9 px-2.5 rounded-full bg-white/15 hover:bg-white/25 flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap"
                      title="Save to Permanent Profile Highlights"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Highlight</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(null)}
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Left/Right Navigation Tap Zones */}
              <div className="relative z-10 flex-1 flex items-center justify-between px-2">
                <button
                  type="button"
                  onClick={() => {
                    if (activeIndex > 0) {
                      setActiveIndex(activeIndex - 1);
                      setProgress(0);
                    }
                  }}
                  className="w-10 h-16 rounded-full bg-black/25 hover:bg-black/45 text-white flex items-center justify-center"
                  aria-label="Previous story"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeIndex + 1 < stories.length) {
                      setActiveIndex(activeIndex + 1);
                      setProgress(0);
                    } else {
                      setActiveIndex(null);
                    }
                  }}
                  className="w-10 h-16 rounded-full bg-black/25 hover:bg-black/45 text-white flex items-center justify-center"
                  aria-label="Next story"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Bottom Caption + Poll/Quiz + Music Sync */}
              <div className="relative z-10 p-4 space-y-3 text-white">
                {activeStory.musicTrack && storyMusicSyncEnabled && (
                  <div className="flex items-center gap-2 text-xs text-white/90">
                    <Music2 className={`w-4 h-4 ${beatPulse ? 'scale-125 text-amber-300' : ''} transition-transform`} />
                    <span className="font-medium truncate">Story Music Sync: {activeStory.musicTrack}</span>
                  </div>
                )}

                {activeStory.poll && (
                  <div className="bg-black/55 backdrop-blur-md border border-white/15 rounded-2xl p-3 space-y-2">
                    <p className="text-xs font-semibold">{activeStory.poll.question}</p>
                    <div className="space-y-1.5">
                      {activeStory.poll.options.map((opt) => {
                        const total = activeStory.poll!.options.reduce((a, b) => a + b.votes, 0) || 1;
                        const pct = Math.round((opt.votes / total) * 100);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onVote(activeStory.id, opt.id)}
                            className="w-full relative overflow-hidden rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-left text-xs flex items-center justify-between"
                          >
                            <span
                              className="absolute inset-y-0 left-0 bg-white/20"
                              style={{ width: `${pct}%` }}
                            />
                            <span className="relative z-10 font-medium">{opt.label}</span>
                            <span className="relative z-10 font-mono-nums">{pct}%</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeStory.quiz && (
                  <div className="bg-black/55 backdrop-blur-md border border-white/15 rounded-2xl p-3 space-y-2">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>{activeStory.quiz.question}</span>
                    </p>
                    <div className="space-y-1.5">
                      {activeStory.quiz.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onVote(activeStory.id, opt.id)}
                          className="w-full rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-left text-xs flex items-center justify-between"
                        >
                          <span>{opt.label}</span>
                          <span className="font-mono-nums text-white/75">{opt.votes} votes</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-sm leading-snug">{activeStory.caption}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
