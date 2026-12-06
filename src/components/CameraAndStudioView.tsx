import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Crop,
  Globe,
  Hash,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  Mic,
  MicOff,
  Music2,
  Pause,
  Play,
  Scissors,
  Settings,
  Sliders,
  Sparkles,
  Square,
  Sticker,
  Type,
  UserPlus,
  Video,
  Volume2,
  Wand2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { SocialPost, UserAccount } from '../types';
import { encryptMediaPayload, generateWatermarkHash } from '../utils/cryptoAndStorage';
import { MUSIC_LIBRARY, MusicTrackItem, playTrackPreview } from '../data/musicLibrary';
import { DynamicBrandIcon } from './DynamicBrandIcon';
import { APP_PERMISSIONS_STORAGE_KEY, getSavedAppPermissions } from './PermissionsOnboardingModal';

interface CameraAndStudioViewProps {
  currentUser: UserAccount;
  token: string;
  initialKind?: 'story' | 'post' | 'reel' | 'video';
  realtimeEncryptionEnabled: boolean;
  invisibleWatermarkEnabled: boolean;
  onPublished: (post: SocialPost) => void;
  onClose?: () => void;
}

const CAMERA_FILTERS = [
  { id: 'none', name: 'Normal', css: 'none', swatch: 'from-amber-400 via-rose-500 to-purple-500' },
  { id: 'green', name: 'Green', css: 'hue-rotate(95deg) saturate(1.8) contrast(1.1)', swatch: 'from-sky-400 to-emerald-400' },
  { id: 'golden', name: 'Golden', css: 'sepia(0.32) saturate(1.4) brightness(1.06)', swatch: 'from-amber-200 via-yellow-500 to-slate-800' },
  { id: 'glow', name: 'Glow', css: 'brightness(1.12) contrast(0.95) saturate(1.15)', swatch: 'from-rose-300 to-pink-400' },
  { id: 'vhs', name: 'Retro', css: 'contrast(1.15) saturate(1.5) hue-rotate(-14deg)', swatch: 'from-cyan-300 to-violet-400' },
  { id: 'noir', name: 'Noir', css: 'grayscale(1) contrast(1.35)', swatch: 'from-slate-800 to-black' },
];

const AR_LENSES = [
  { id: 'none', label: 'Off' },
  { id: 'halo', label: 'Halo' },
  { id: 'grid', label: 'Layout' },
  { id: 'pulse', label: 'Beat' },
];

export function CameraAndStudioView({
  currentUser,
  token,
  initialKind = 'reel',
  realtimeEncryptionEnabled,
  invisibleWatermarkEnabled,
  onPublished,
  onClose,
}: CameraAndStudioViewProps) {
  const [step, setStep] = useState<'camera' | 'editor' | 'share'>('camera');
  const [kind, setKind] = useState<'story' | 'post' | 'reel' | 'video' | 'live'>(initialKind);

  // Hardware Camera (never re-prompts for mic on every camera open)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [flashOn, setFlashOn] = useState(false);
  const [speedLabel, setSpeedLabel] = useState<'1x' | '1.5x' | '2x' | '0.5x'>('1x');
  const [timerLabel, setTimerLabel] = useState<'Off' | '3s' | '10s'>('3s');
  const [selectedFilter, setSelectedFilter] = useState(CAMERA_FILTERS[0]);
  const [selectedLens, setSelectedLens] = useState('none');
  const [voiceControlOn, setVoiceControlOn] = useState(false);

  // Modals / Drawers
  const [musicDrawerOpen, setMusicDrawerOpen] = useState(false);
  const [studioToolsOpen, setStudioToolsOpen] = useState(false);
  const [musicSourceFilter, setMusicSourceFilter] = useState<'All' | 'Instagram' | 'Snapchat' | 'YouTube'>('All');
  const [selectedTrack, setSelectedTrack] = useState<MusicTrackItem>(MUSIC_LIBRARY[0]);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const stopAudioRef = useRef<(() => void) | null>(null);

  // Editor Timeline State (Image 3)
  const [editorPlaying, setEditorPlaying] = useState(true);
  const [playheadPct, setPlayheadPct] = useState(42);
  const [overlayText, setOverlayText] = useState('');

  // Share State (Image 2)
  const [mediaUrl, setMediaUrl] = useState<string>('/src/assets/images/feed_mountain_sunrise_1796473872720.jpg');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [tagPeople, setTagPeople] = useState('');
  const [locationText, setLocationText] = useState('Grand Canyon National Park');
  const [visibility, setVisibility] = useState<'public' | 'private' | 'close_friends' | 'unlisted'>('public');
  const [allowComments, setAllowComments] = useState(true);
  const [shareToStory, setShareToStory] = useState(false);

  const [addOutro, setAddOutro] = useState(true);
  const [addMagicShadow, setAddMagicShadow] = useState(true);
  const [upscale4K, setUpscale4K] = useState(true);
  const [stabilizeVideo, setStabilizeVideo] = useState(true);
  const [attachPoll, setAttachPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptA, setPollOptA] = useState('Yes');
  const [pollOptB, setPollOptB] = useState('No');

  // AI Creation & Batch Tools
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [voiceScript, setVoiceScript] = useState('Check out this new reel!');
  const [voicePersona, setVoicePersona] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Kore');
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string | null>(null);
  const [batchDone, setBatchDone] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Open Camera with video only unless microphone was already granted once
  const startCamera = async (includeAudioOnce = false) => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable');
      const savedPerms = getSavedAppPermissions();
      const wantAudio = includeAudioOnce || Boolean(savedPerms?.microphone);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: wantAudio,
      });
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraActive(true);
    } catch {
      setCameraError('Tap to allow camera or choose from gallery');
      setCameraActive(false);
    }
  };

  useEffect(() => {
    startCamera(false);
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      stopAudioRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (recordingState !== 'recording') return;
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recordingState]);

  useEffect(() => {
    if (step !== 'editor' || !editorPlaying) return;
    const id = window.setInterval(() => {
      setPlayheadPct((p) => (p >= 100 ? 0 : p + 1));
    }, 150);
    return () => window.clearInterval(id);
  }, [step, editorPlaying]);

  useEffect(() => {
    if (!voiceControlOn) return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec() as {
      continuous: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
      stop: () => void;
    };
    rec.continuous = true;
    rec.onresult = (ev) => {
      const text = ev.results[ev.results.length - 1][0].transcript.toLowerCase();
      if (text.includes('start')) handleStartOrResumeRecord();
      else if (text.includes('pause')) handlePauseRecord();
      else if (text.includes('stop')) handleStopRecord();
      else if (text.includes('photo') || text.includes('capture')) handleCapturePhoto();
    };
    try {
      rec.start();
    } catch {
      // Ignore
    }
    return () => {
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    };
  });

  const handleCapturePhoto = () => {
    if (!videoRef.current || !cameraActive) {
      setStep('editor');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 1080;
    canvas.height = videoRef.current.videoHeight || 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.filter = selectedFilter.css;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    setMediaUrl(canvas.toDataURL('image/jpeg', 0.92));
    setMediaType('image');
    setStep('editor');
  };

  const handleStartOrResumeRecord = async () => {
    // Request mic audio track only once when user actually starts video recording & hasn't granted yet
    const saved = getSavedAppPermissions();
    if (streamRef.current && streamRef.current.getAudioTracks().length === 0 && saved?.microphone === false) {
      // Respect user's one-time choice without nagging
    } else if (streamRef.current && streamRef.current.getAudioTracks().length === 0 && !saved) {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStream.getAudioTracks().forEach((t) => streamRef.current?.addTrack(t));
        localStorage.setItem(
          APP_PERMISSIONS_STORAGE_KEY,
          JSON.stringify({ prompted: true, camera: true, microphone: true, storage: true, notifications: false })
        );
      } catch {
        localStorage.setItem(
          APP_PERMISSIONS_STORAGE_KEY,
          JSON.stringify({ prompted: true, camera: true, microphone: false, storage: true, notifications: false })
        );
      }
    }

    if (!streamRef.current) return;
    if (recordingState === 'paused' && recorderRef.current?.state === 'paused') {
      recorderRef.current.resume();
      setRecordingState('recording');
      return;
    }
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setMediaUrl(URL.createObjectURL(blob));
      setMediaType('video');
      setStep('editor');
    };
    recorderRef.current = recorder;
    recorder.start(250);
    setRecordSeconds(0);
    setRecordingState('recording');
  };

  const handlePauseRecord = () => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.pause();
      setRecordingState('paused');
    }
  };

  const handleStopRecord = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      setRecordingState('idle');
    }
  };

  const applyCanvasEnhance = async (mode: 'upscale' | 'bg' | 'sticker' | 'outro' | 'text') => {
    if (mediaType !== 'image') return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = mediaUrl;
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej();
    });
    const scale = mode === 'upscale' ? 1.5 : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(2000, Math.round(img.naturalWidth * scale)) || 1080;
    canvas.height = Math.min(2000, Math.round(img.naturalHeight * scale)) || 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (mode === 'bg') {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(canvas.width / 2, canvas.height / 2, canvas.width * 0.36, canvas.height * 0.42, 0, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.filter = mode === 'upscale' ? 'contrast(1.14) saturate(1.18)' : selectedFilter.css;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (mode === 'bg') ctx.restore();
    ctx.filter = 'none';
    if (mode === 'sticker') {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.roundRect(canvas.width - 180, 24, 156, 40, 12);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('ENJOY', canvas.width - 130, 50);
    }
    if (mode === 'text' && overlayText.trim()) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.roundRect(canvas.width * 0.12, canvas.height * 0.45, canvas.width * 0.76, 56, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(overlayText.trim(), canvas.width / 2, canvas.height * 0.45 + 36);
      ctx.textAlign = 'start';
    }
    if (mode === 'outro' || addMagicShadow) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, canvas.height - 50, canvas.width, 50);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(currentUser.userId, 24, canvas.height - 18);
    }
    setMediaUrl(canvas.toDataURL('image/jpeg', 0.92));
  };

  const runAiCaption = async () => {
    setAiBusy('caption');
    try {
      const res = await fetch('/api/ai/caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ topic: title || aiPrompt || 'creative moment', tone: 'short and punchy' }),
      });
      const data = await res.json();
      if (res.ok && data.captions?.[0]) setCaption(data.captions[0]);
    } finally {
      setAiBusy(null);
    }
  };

  const runAiHashtags = async () => {
    setAiBusy('tags');
    try {
      const res = await fetch('/api/ai/hashtags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ topic: caption || title || 'trending' }),
      });
      const data = await res.json();
      if (res.ok && data.hashtags) setHashtagsText(data.hashtags.slice(0, 6).join(' '));
    } finally {
      setAiBusy(null);
    }
  };

  const runAiImage = async () => {
    if (!aiPrompt.trim()) return;
    setAiBusy('image');
    try {
      const res = await fetch('/api/ai/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ prompt: aiPrompt, mode: 'artwork' }),
      });
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        setMediaUrl(data.imageUrl);
        setMediaType('image');
        setStudioToolsOpen(false);
        setStep('editor');
      }
    } finally {
      setAiBusy(null);
    }
  };

  const runAiVoiceChanger = async () => {
    setAiBusy('voice');
    try {
      const res = await fetch('/api/ai/voice-changer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text: voiceScript, voiceName: voicePersona, style: voicePersona }),
      });
      const data = await res.json();
      if (res.ok && data.audioDataUrl) setVoiceAudioUrl(data.audioDataUrl);
    } finally {
      setAiBusy(null);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    try {
      let encryptedMediaPayload: string | undefined;
      if (realtimeEncryptionEnabled) {
        encryptedMediaPayload = await encryptMediaPayload(
          JSON.stringify({ mediaUrl: mediaUrl.slice(0, 3000), author: currentUser.userId }),
          currentUser.accountId
        );
      }
      const invisibleWatermarkHash = invisibleWatermarkEnabled ? generateWatermarkHash(currentUser.userId) : undefined;
      const hashtags = hashtagsText
        .split(/\s+/)
        .filter((h) => h.startsWith('#'))
        .slice(0, 10);

      const postKind = kind === 'live' ? 'reel' : kind;

      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          kind: postKind,
          title: title || undefined,
          caption: [caption, tagPeople ? `with ${tagPeople}` : '', locationText ? `at ${locationText}` : '']
            .filter(Boolean)
            .join(' '),
          hashtags,
          mediaUrl,
          mediaType,
          durationSec: postKind === 'video' ? 360 : postKind === 'reel' ? Math.max(15, recordSeconds || 20) : undefined,
          visibility,
          musicTrack: `${selectedTrack.title} · ${selectedTrack.artist}`,
          watermarkText: addMagicShadow ? currentUser.userId : undefined,
          invisibleWatermarkHash,
          encryptedMediaPayload,
          poll:
            attachPoll && pollQuestion.trim()
              ? {
                  question: pollQuestion.trim(),
                  options: [
                    { id: 'po1', label: pollOptA || 'Yes', votes: 1 },
                    { id: 'po2', label: pollOptB || 'No', votes: 0 },
                  ],
                }
              : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) onPublished(data.post);
    } finally {
      setPublishing(false);
    }
  };

  const filteredMusic =
    musicSourceFilter === 'All' ? MUSIC_LIBRARY : MUSIC_LIBRARY.filter((m) => m.source === musicSourceFilter);

  return (
    <div className="pb-6">
      {/* STEP 1: IMAGE 1 CAMERA SCREEN */}
      {step === 'camera' && (
        <div className="mx-auto w-full max-w-[420px] bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800">
          {/* Top White/Clean Header Bar matching Image 1 */}
          <div className="h-12 px-4 flex items-center justify-between bg-white dark:bg-slate-900">
            <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center" aria-label="Back">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5">
              <DynamicBrandIcon iconId="prism" size={24} />
              <span className="text-base font-extrabold font-display">Enjoy</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setStudioToolsOpen(true)} className="w-8 h-8 flex items-center justify-center" aria-label="Settings">
                <Settings className="w-5 h-5" />
              </button>
              <button type="button" onClick={() => setFlashOn((f) => !f)} className="w-8 h-8 flex items-center justify-center" aria-label="Flash">
                {flashOn ? <Zap className="w-5 h-5 text-amber-500" /> : <ZapOff className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Camera Viewport */}
          <div className="relative aspect-[9/14] bg-black text-white overflow-hidden">
            {cameraActive ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                style={{ filter: selectedFilter.css }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
                <Camera className="w-10 h-10 text-white/60" />
                <p className="text-xs font-semibold text-white/80">{cameraError || 'Camera preview'}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => startCamera(false)} className="px-4 py-2 rounded-xl bg-white text-black text-xs font-bold">
                    Open Camera
                  </button>
                  <label className="px-4 py-2 rounded-xl bg-white/20 text-xs font-semibold cursor-pointer">
                    Gallery
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setMediaUrl(URL.createObjectURL(f));
                        setMediaType(f.type.startsWith('video/') ? 'video' : 'image');
                        setStep('editor');
                      }}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Lens Overlays */}
            {selectedLens === 'halo' && <div className="absolute inset-8 rounded-full border-4 border-amber-300/60 pointer-events-none" />}
            {selectedLens === 'grid' && <div className="absolute inset-4 border-2 border-white/60 rounded-2xl pointer-events-none" />}
            {selectedLens === 'pulse' && <div className="absolute inset-6 border-4 border-rose-400/70 rounded-3xl animate-pulse pointer-events-none" />}

            {/* Top-Right White "Next >" Pill (Image 1) */}
            <button
              type="button"
              onClick={() => setStep('editor')}
              className="absolute top-3 right-3 z-10 h-8 px-3 rounded-lg bg-white text-slate-900 text-xs font-bold flex items-center gap-0.5 shadow"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            {recordingState !== 'idle' && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-600 text-xs font-mono-nums font-bold z-10">
                {recordingState === 'paused' ? 'PAUSED ' : 'REC '}
                {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:{String(recordSeconds % 60).padStart(2, '0')}
              </span>
            )}

            {/* Left Floating Glass Capsule: Audio, Speed, Timer, Layout, Effects (Image 1) */}
            <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-black/50 backdrop-blur-md rounded-2xl py-3 px-2 flex flex-col items-center gap-3.5 text-white">
              <button type="button" onClick={() => setMusicDrawerOpen(true)} className="flex flex-col items-center gap-0.5">
                <Music2 className="w-4 h-4" />
                <span className="text-[10px] font-medium">Audio</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const order: Array<'1x' | '1.5x' | '2x' | '0.5x'> = ['1x', '1.5x', '2x', '0.5x'];
                  setSpeedLabel(order[(order.indexOf(speedLabel) + 1) % order.length]);
                }}
                className="flex flex-col items-center gap-0.5"
              >
                <span className="w-5 h-5 rounded-full border border-white/80 text-[9px] font-bold flex items-center justify-center">{speedLabel}</span>
                <span className="text-[10px] font-medium">Speed</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const order: Array<'Off' | '3s' | '10s'> = ['Off', '3s', '10s'];
                  setTimerLabel(order[(order.indexOf(timerLabel) + 1) % order.length]);
                }}
                className="flex flex-col items-center gap-0.5"
              >
                <Clock className="w-4 h-4" />
                <span className="text-[10px] font-medium">{timerLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = AR_LENSES.findIndex((l) => l.id === selectedLens);
                  setSelectedLens(AR_LENSES[(idx + 1) % AR_LENSES.length].id);
                }}
                className="flex flex-col items-center gap-0.5"
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="text-[10px] font-medium">Layout</span>
              </button>
              <button type="button" onClick={() => setStudioToolsOpen(true)} className="flex flex-col items-center gap-0.5">
                <Wand2 className="w-4 h-4" />
                <span className="text-[10px] font-medium">Effects</span>
              </button>
              <button type="button" onClick={() => setVoiceControlOn((v) => !v)} className="flex flex-col items-center gap-0.5">
                {voiceControlOn ? <Mic className="w-4 h-4 text-emerald-400" /> : <MicOff className="w-4 h-4 opacity-70" />}
                <span className="text-[10px] font-medium">Voice</span>
              </button>
            </div>

            {/* Bottom Filter Bubbles + White Shutter + Bottom Mode Bar (Image 1) */}
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent pt-6 pb-3 px-3 space-y-3 z-10">
              <div className="flex items-center justify-center gap-2.5 overflow-x-auto no-scrollbar">
                {CAMERA_FILTERS.slice(0, 3).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFilter(f)}
                    className={`w-10 h-10 rounded-full bg-gradient-to-tr ${f.swatch} shrink-0 border-2 ${
                      selectedFilter.id === f.id ? 'border-white scale-110' : 'border-white/50'
                    }`}
                    title={f.name}
                  />
                ))}

                {/* Center Shutter / Record Controls */}
                {recordingState === 'idle' ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        handleStartOrResumeRecord();
                      }}
                      className="w-16 h-16 rounded-full border-4 border-white bg-white shadow-lg active:scale-95 transition-transform"
                      aria-label="Capture"
                    />
                    <button
                      type="button"
                      onClick={handleStartOrResumeRecord}
                      disabled={!cameraActive}
                      className="w-9 h-9 rounded-full bg-rose-600 border-2 border-white flex items-center justify-center disabled:opacity-40"
                      title="Record Video"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={recordingState === 'recording' ? handlePauseRecord : handleStartOrResumeRecord}
                      className="w-12 h-12 rounded-full bg-amber-500 flex items-center justify-center"
                    >
                      {recordingState === 'recording' ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleStopRecord}
                      className="w-12 h-12 rounded-full bg-rose-600 border-2 border-white flex items-center justify-center"
                    >
                      <Square className="w-4 h-4 fill-white" />
                    </button>
                  </div>
                )}

                {CAMERA_FILTERS.slice(3, 6).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFilter(f)}
                    className={`w-10 h-10 rounded-full bg-gradient-to-tr ${f.swatch} shrink-0 border-2 ${
                      selectedFilter.id === f.id ? 'border-white scale-110' : 'border-white/50'
                    }`}
                    title={f.name}
                  />
                ))}
              </div>

              {/* Post / Story / Reel / Video / Live Bottom Tabs (Image 1) */}
              <div className="flex items-center justify-between px-4 pt-1 text-xs font-semibold">
                <label className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center cursor-pointer" title="Gallery">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setMediaUrl(URL.createObjectURL(f));
                      setMediaType(f.type.startsWith('video/') ? 'video' : 'image');
                      setStep('editor');
                    }}
                  />
                </label>
                {(['post', 'story', 'reel', 'video', 'live'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setKind(m)}
                    className={`capitalize pb-1 relative ${kind === m ? 'text-white font-bold' : 'text-white/55'}`}
                  >
                    {m}
                    {kind === m && (
                      <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-pink-500 to-amber-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: IMAGE 3 TIMELINE EDITOR SCREEN */}
      {step === 'editor' && (
        <div className="mx-auto w-full max-w-[420px] bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800">
          <div className="h-12 px-4 flex items-center justify-between bg-white dark:bg-slate-900">
            <button type="button" onClick={() => setStep('camera')} className="w-8 h-8 flex items-center justify-center" aria-label="Back">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5">
              <DynamicBrandIcon iconId="prism" size={24} />
              <span className="text-base font-extrabold font-display">Enjoy</span>
            </div>
            <button type="button" onClick={() => setStudioToolsOpen(true)} className="w-8 h-8 flex items-center justify-center" aria-label="Settings">
              <Settings className="w-5 h-5" />
            </button>
          </div>

          <div className="relative aspect-[9/14] bg-slate-950 text-white overflow-hidden flex flex-col justify-between">
            {/* Blurred ambient backdrop */}
            <img src={mediaUrl} alt="" className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-110 pointer-events-none" />

            <div className="relative z-10 p-3 flex justify-end">
              <button
                type="button"
                onClick={() => setStep('share')}
                className="h-8 px-3 rounded-lg bg-white text-slate-900 text-xs font-bold flex items-center gap-0.5 shadow"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Center Floating Media Card (Image 3) */}
            <div className="relative z-10 mx-auto w-[58%] aspect-[9/14] rounded-2xl overflow-hidden shadow-2xl border border-white/20">
              {mediaType === 'video' ? (
                <video src={mediaUrl} autoPlay={editorPlaying} loop muted playsInline style={{ filter: selectedFilter.css }} className="w-full h-full object-cover" />
              ) : (
                <img src={mediaUrl} alt="Edit preview" style={{ filter: selectedFilter.css }} className="w-full h-full object-cover" />
              )}
              {overlayText && (
                <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 bg-black/55 rounded-xl px-2 py-1 text-center text-xs font-bold">
                  {overlayText}
                </div>
              )}
            </div>

            {/* Bottom Timeline Filmstrip + Waveform + Tools (Image 3) */}
            <div className="relative z-10 bg-black/75 backdrop-blur-md pt-3 pb-3 px-3 space-y-3">
              <div className="flex justify-between text-[10px] text-white/60 font-mono-nums px-8">
                <span>00:05</span>
                <span>00:10</span>
                <span>00:15</span>
                <span>00:20</span>
              </div>

              <div className="relative flex items-center gap-2">
                <button type="button" onClick={() => setEditorPlaying((p) => !p)} className="w-7 h-7 flex items-center justify-center shrink-0">
                  {editorPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
                </button>
                <div className="flex-1 space-y-1.5 relative">
                  <div className="h-9 rounded-lg overflow-hidden grid grid-cols-5 border border-white/20">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <img key={i} src={mediaUrl} alt="" className="w-full h-full object-cover opacity-90" />
                    ))}
                  </div>
                  <div className="h-5 rounded-md bg-white/10 px-2 flex items-center gap-0.5 overflow-hidden">
                    {Array.from({ length: 34 }).map((_, i) => (
                      <span
                        key={i}
                        className="flex-1 bg-white/70 rounded-full"
                        style={{ height: `${25 + ((i * 19) % 70)}%` }}
                      />
                    ))}
                  </div>
                  <div className="absolute -top-1 -bottom-1 w-0.5 bg-white shadow" style={{ left: `${playheadPct}%` }} />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pt-1">
                {[
                  { label: 'Trim', icon: Scissors, onClick: () => setPlayheadPct(10) },
                  { label: 'Music', icon: Music2, onClick: () => setMusicDrawerOpen(true) },
                  {
                    label: 'Filter',
                    icon: Sliders,
                    onClick: () => {
                      const idx = CAMERA_FILTERS.findIndex((f) => f.id === selectedFilter.id);
                      setSelectedFilter(CAMERA_FILTERS[(idx + 1) % CAMERA_FILTERS.length]);
                    },
                  },
                  { label: 'Effects', icon: Wand2, onClick: () => setStudioToolsOpen(true) },
                  {
                    label: 'Text',
                    icon: Type,
                    onClick: () => {
                      const next = overlayText ? '' : 'Enjoy';
                      setOverlayText(next);
                    },
                  },
                  { label: 'Sticker', icon: Sticker, onClick: () => applyCanvasEnhance('sticker') },
                  {
                    label: 'Speed',
                    icon: Play,
                    onClick: () => setSpeedLabel((s) => (s === '1x' ? '1.5x' : '1x')),
                  },
                  { label: 'Crop', icon: Crop, onClick: () => applyCanvasEnhance('upscale') },
                ].map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button key={tool.label} type="button" onClick={tool.onClick} className="flex flex-col items-center gap-1 min-w-[44px] shrink-0 text-white/90">
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px]">{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: IMAGE 2 NEW POST / SHARE SCREEN */}
      {step === 'share' && (
        <form onSubmit={handlePublish} className="mx-auto w-full max-w-[440px] space-y-3">
          {/* Top Enjoy Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl px-4 h-12 flex items-center justify-between border border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setStep('editor')} className="w-8 h-8 flex items-center justify-center">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5">
              <DynamicBrandIcon iconId="prism" size={24} />
              <span className="text-base font-extrabold font-display">Enjoy</span>
            </div>
            <div className="w-8" />
          </div>

          {/* Subheader Card (< New Post) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl px-4 py-3 flex items-center justify-between border border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setStep('editor')} className="text-slate-600 dark:text-slate-300">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h3 className="text-sm font-bold font-display capitalize">New {kind === 'live' ? 'Reel' : kind}</h3>
            <div className="w-4" />
          </div>

          {/* Thumbnail + Caption Card (Image 2) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex gap-3 items-start">
              <div className="w-20 h-24 rounded-xl overflow-hidden bg-slate-950 shrink-0">
                {mediaType === 'video' ? (
                  <video src={mediaUrl} className="w-full h-full object-cover" />
                ) : (
                  <img src={mediaUrl} alt="Preview" style={{ filter: selectedFilter.css }} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                {kind === 'video' && (
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Video title..."
                    className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                )}
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={3}
                  placeholder="Write a caption... #hashtags"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={runAiCaption} disabled={aiBusy !== null} className="flex-1 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiBusy === 'caption' ? '...' : 'AI Caption'}</span>
              </button>
              <button type="button" onClick={runAiHashtags} disabled={aiBusy !== null} className="flex-1 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1">
                <Hash className="w-3.5 h-3.5" />
                <span>{aiBusy === 'tags' ? '...' : 'AI Hashtags'}</span>
              </button>
            </div>
            {hashtagsText && (
              <input
                type="text"
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                className="w-full h-8 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs accent-text"
              />
            )}
          </div>

          {/* Options List Card (Image 2) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl px-4 divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800">
            <div className="py-3 flex items-center gap-3 text-xs">
              <UserPlus className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">Tag People</p>
                <input
                  type="text"
                  value={tagPeople}
                  onChange={(e) => setTagPeople(e.target.value)}
                  placeholder="Add @user_id"
                  className="w-full text-[11px] text-slate-500 bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div className="py-3 flex items-center gap-3 text-xs">
              <MapPin className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">Add Location</p>
                <input
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  className="w-full text-[11px] text-slate-500 bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <button type="button" onClick={() => setMusicDrawerOpen(true)} className="w-full py-3 flex items-center justify-between text-xs text-left">
              <span className="flex items-center gap-3 font-semibold">
                <Music2 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <span>Add Music</span>
              </span>
              <span className="text-[11px] text-slate-500 truncate max-w-[160px]">{selectedTrack.title}</span>
            </button>

            <div className="py-3 flex items-center justify-between text-xs">
              <span className="flex items-center gap-3 font-semibold">
                <Globe className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <span>Audience</span>
              </span>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as typeof visibility)}
                className="text-xs font-medium text-slate-500 bg-transparent text-right focus:outline-none"
              >
                <option value="public" className="dark:bg-slate-900">Public</option>
                <option value="close_friends" className="dark:bg-slate-900">Close Friends</option>
                <option value="unlisted" className="dark:bg-slate-900">Unlisted</option>
                <option value="private" className="dark:bg-slate-900">Only Me</option>
              </select>
            </div>

            <button type="button" onClick={() => setStudioToolsOpen(true)} className="w-full py-3 flex items-center justify-between text-xs">
              <span className="flex items-center gap-3 font-semibold">
                <Settings className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <span>Advanced Settings</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {/* Toggles Card (Image 2) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl px-4 divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800">
            <div className="py-3 flex items-center justify-between text-xs font-semibold">
              <span>Allow Comments</span>
              <button
                type="button"
                onClick={() => setAllowComments((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${allowComments ? 'bg-slate-900 dark:bg-sky-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'}`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
            <div className="py-3 flex items-center justify-between text-xs font-semibold">
              <span>Share to Story</span>
              <button
                type="button"
                onClick={() => setShareToStory((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${shareToStory ? 'bg-slate-900 dark:bg-sky-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'}`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
          </div>

          {/* Full-Width Orange-Purple Gradient Share Button (Image 2) */}
          <button
            type="submit"
            disabled={publishing}
            className="w-full h-12 rounded-2xl bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 text-white font-bold text-sm shadow-lg active:scale-[0.99] transition-transform disabled:opacity-60"
          >
            {publishing ? 'Sharing...' : `Share ${kind === 'post' ? 'Post' : kind === 'video' ? 'Video' : kind === 'story' ? 'Story' : 'Reel'}`}
          </button>
        </form>
      )}

      {/* MUSIC LIBRARY PICKER (Instagram, Snapchat, YouTube Songs) */}
      {musicDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4" onClick={() => { stopAudioRef.current?.(); setPreviewingId(null); setMusicDrawerOpen(false); }}>
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-4 space-y-3 max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Music</h4>
              <button type="button" onClick={() => { stopAudioRef.current?.(); setPreviewingId(null); setMusicDrawerOpen(false); }}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-1.5">
              {(['All', 'Instagram', 'Snapchat', 'YouTube'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setMusicSourceFilter(src)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${musicSourceFilter === src ? 'accent-bg' : 'bg-slate-100 dark:bg-slate-800'}`}
                >
                  {src}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredMusic.map((track) => {
                const isSelected = selectedTrack.id === track.id;
                const isPlaying = previewingId === track.id;
                return (
                  <div key={track.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                      onClick={() => {
                        setSelectedTrack(track);
                        stopAudioRef.current?.();
                        setPreviewingId(null);
                        setMusicDrawerOpen(false);
                      }}
                    >
                      <img src={track.cover} alt={track.title} className="w-11 h-11 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{track.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">{track.artist} · {track.source} · {track.duration}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          stopAudioRef.current?.();
                          if (isPlaying) setPreviewingId(null);
                          else {
                            stopAudioRef.current = playTrackPreview(track.freqBase);
                            setPreviewingId(track.id);
                          }
                        }}
                        className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      {isSelected && <Check className="w-4 h-4 accent-text" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ADVANCED STUDIO SETTINGS SHEET */}
      {studioToolsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4" onClick={() => setStudioToolsOpen(false)}>
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Studio Settings</h4>
              <button type="button" onClick={() => setStudioToolsOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="flex items-center justify-between py-1"><span>4K AI Upscaler</span><input type="checkbox" checked={upscale4K} onChange={(e) => setUpscale4K(e.target.checked)} /></label>
              <label className="flex items-center justify-between py-1"><span>Video Stabilizer</span><input type="checkbox" checked={stabilizeVideo} onChange={(e) => setStabilizeVideo(e.target.checked)} /></label>
              <label className="flex items-center justify-between py-1"><span>Magic Shadow Stamp</span><input type="checkbox" checked={addMagicShadow} onChange={(e) => setAddMagicShadow(e.target.checked)} /></label>
              <label className="flex items-center justify-between py-1"><span>Auto Outro @user_id</span><input type="checkbox" checked={addOutro} onChange={(e) => setAddOutro(e.target.checked)} /></label>
              <label className="flex items-center justify-between py-1"><span>Attach Poll</span><input type="checkbox" checked={attachPoll} onChange={(e) => setAttachPoll(e.target.checked)} /></label>
            </div>

            {attachPoll && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <input type="text" value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="Poll question..." className="w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={pollOptA} onChange={(e) => setPollOptA(e.target.value)} className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
                  <input value={pollOptB} onChange={(e) => setPollOptB(e.target.value)} className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={() => { applyCanvasEnhance('bg'); setStudioToolsOpen(false); }} className="h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">BG Remover</button>
              <button type="button" onClick={() => { applyCanvasEnhance('sticker'); setStudioToolsOpen(false); }} className="h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">Sticker</button>
              <button type="button" onClick={() => setBatchDone(true)} className="h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">{batchDone ? 'Batch Done' : 'Batch Edit'}</button>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold">AI Image Generator</p>
              <div className="flex gap-2">
                <input type="text" value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="Describe artwork..." className="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
                <button type="button" onClick={runAiImage} disabled={aiBusy !== null} className="h-9 px-3 rounded-xl accent-bg text-xs font-semibold">{aiBusy === 'image' ? '...' : 'Generate'}</button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold flex items-center gap-1.5"><Volume2 className="w-3.5 h-3.5" /><span>AI Voice Changer</span></p>
              <input type="text" value={voiceScript} onChange={(e) => setVoiceScript(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
              <div className="flex gap-2">
                <select value={voicePersona} onChange={(e) => setVoicePersona(e.target.value as typeof voicePersona)} className="h-9 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
                  <option value="Kore">Kore</option>
                  <option value="Puck">Puck</option>
                  <option value="Charon">Charon</option>
                  <option value="Fenrir">Fenrir</option>
                  <option value="Zephyr">Zephyr</option>
                </select>
                <button type="button" onClick={runAiVoiceChanger} disabled={aiBusy !== null} className="flex-1 h-9 rounded-xl accent-bg text-xs font-semibold">{aiBusy === 'voice' ? '...' : 'Generate'}</button>
              </div>
              {voiceAudioUrl && <audio controls src={voiceAudioUrl} className="w-full" />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
