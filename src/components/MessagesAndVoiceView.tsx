import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCheck,
  Image as ImageIcon,
  Lock,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  SquarePen,
  Unlock,
  Video,
  X,
} from 'lucide-react';
import { ChatMessage, UserAccount } from '../types';
import { DynamicBrandIcon } from './DynamicBrandIcon';

interface MessagesAndVoiceViewProps {
  currentUser: UserAccount;
  token: string;
  ghostMode: boolean;
  onToggleGhostMode: () => void;
  chatTheme: string;
  onChangeChatTheme: (theme: string) => void;
}

const CHAT_THEMES: Record<string, string> = {
  'Violet Glow':
    'bg-gradient-to-b from-purple-100 via-fuchsia-50 to-purple-200 dark:from-[#2e0249] dark:via-[#1e0338] dark:to-[#120124]',
  'Ocean Mist': 'bg-[#efeae2] dark:bg-[#0b141a]',
  'Forest Calm': 'bg-emerald-50/80 dark:bg-[#0b1814]',
  'Sunset Rose': 'bg-rose-50/80 dark:bg-[#1a0e14]',
};

const THREADS = [
  {
    id: 'squad_4',
    name: 'Meera & Squad',
    handle: '@meera_beats-99',
    avatar: '/src/assets/images/avatar_creator_two_1796473874169.jpg',
    unread: 2,
    locked: false,
    preview: 'Hey, that mountain reel was amazing!',
    time: '10:09 AM',
    activeNow: true,
  },
  {
    id: 'aarav_dm',
    name: 'Aarav Mehta',
    handle: '@aarav_films.01',
    avatar: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
    unread: 1,
    locked: false,
    preview: "Let's plan that trip!",
    time: '1 hr ago',
    activeNow: true,
  },
  {
    id: 'secret_vault',
    name: 'Locked Chat',
    handle: '@close_friends',
    avatar: '/src/assets/images/reel_neon_dance_1796473872837.jpg',
    unread: 3,
    locked: true,
    preview: 'Sent a photo',
    time: 'Yest.',
    activeNow: false,
  },
];

export function MessagesAndVoiceView({
  currentUser,
  token,
  ghostMode,
  onToggleGhostMode,
  chatTheme,
  onChangeChatTheme,
}: MessagesAndVoiceViewProps) {
  const [activeThreadId, setActiveThreadId] = useState('squad_4');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [unlockedThreads, setUnlockedThreads] = useState<Record<string, boolean>>({});
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState(false);

  // Dedicated Message Settings Sheet
  const [msgSettingsOpen, setMsgSettingsOpen] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<{ summary: string; bullets: string[] } | null>(null);

  // Group Voice Call
  const wsRef = useRef<WebSocket | null>(null);
  const [inVoiceCall, setInVoiceCall] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceMembers, setVoiceMembers] = useState<Array<{ handle: string; avatar: string; muted?: boolean }>>([]);

  const activeThread = THREADS.find((t) => t.id === activeThreadId) || THREADS[0];
  const isLocked = activeThread.locked && !unlockedThreads[activeThread.id];

  const filteredThreads = THREADS.filter(
    (t) =>
      !searchTerm.trim() ||
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.handle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    fetch(`/api/messages?threadId=${encodeURIComponent(activeThreadId)}`)
      .then((r) => r.json())
      .then((d) => setMessages(d.messages || []))
      .catch(() => {});
    setAiSummary(null);
  }, [activeThreadId]);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'voice_call:state') {
          setVoiceMembers(data.participants || []);
        } else if (data.type === 'chat:new_message' && data.threadId === activeThreadId && data.message) {
          setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
        }
      } catch {
        // Ignore
      }
    };
    return () => ws.close();
  }, [activeThreadId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input.trim();
    setInput('');
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ threadId: activeThreadId, text, isGhost: ghostMode }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      wsRef.current?.send(JSON.stringify({ type: 'chat:broadcast', threadId: activeThreadId, message: data.message }));
    }
  };

  const handleAiSummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await fetch('/api/ai/chat-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages }),
      });
      const data = await res.json();
      if (res.ok) setAiSummary(data);
    } finally {
      setSummaryLoading(false);
    }
  };

  const toggleVoiceCall = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (!inVoiceCall) {
      wsRef.current.send(
        JSON.stringify({ type: 'voice_call:join', handle: currentUser.userId, avatar: currentUser.avatar, muted })
      );
      setInVoiceCall(true);
    } else {
      wsRef.current.send(JSON.stringify({ type: 'voice_call:leave' }));
      setInVoiceCall(false);
    }
  };

  const themeBg = CHAT_THEMES[chatTheme] || CHAT_THEMES['Violet Glow'];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[580px] shadow-sm">
      {/* Left: Image 7 Clean Messages Inbox */}
      <div className={`md:col-span-5 border-r border-slate-200 dark:border-slate-800 flex flex-col p-4 space-y-3 ${mobileShowChat ? 'hidden md:flex' : 'flex'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DynamicBrandIcon iconId="prism" size={26} />
            <span className="text-base font-extrabold font-display">Enjoy</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMobileShowChat(true)}
              className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              aria-label="New message"
            >
              <SquarePen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMsgSettingsOpen(true)}
              className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              aria-label="Message Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <h2 className="text-2xl font-extrabold font-display tracking-tight">Messages</h2>

        {/* Rounded Search Bar (Image 7) */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="w-full h-9 pl-9 pr-3 rounded-full bg-slate-100 dark:bg-slate-800 text-xs focus:outline-none"
          />
        </div>

        {/* Clean Inbox Thread List (Image 7) */}
        <div className="flex-1 overflow-y-auto space-y-1 pt-1">
          {filteredThreads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => {
                setActiveThreadId(thread.id);
                setMobileShowChat(true);
              }}
              className={`w-full p-2.5 rounded-2xl flex items-center gap-3 text-left transition-colors ${
                activeThreadId === thread.id ? 'bg-slate-100 dark:bg-slate-800/80' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <img src={thread.avatar} alt={thread.name} className="w-12 h-12 rounded-full object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold truncate flex items-center gap-1">
                    {thread.locked && <Lock className="w-3 h-3 shrink-0" />}
                    <span>{thread.name}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 shrink-0">{thread.time}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <p className="text-xs text-slate-500 truncate">{thread.preview}</p>
                  {thread.unread > 0 && (
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {thread.unread}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Image 5 Lavender / Deep Violet Chat View */}
      <div className={`md:col-span-7 flex flex-col ${themeBg} ${mobileShowChat ? 'flex' : 'hidden md:flex'}`}>
        {/* Top Conversation Header (Image 5) */}
        <div className="px-3 py-3 bg-white/75 dark:bg-black/35 backdrop-blur-md border-b border-purple-200/50 dark:border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileShowChat(false)}
              className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center"
              aria-label="Back to chats"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <img src={activeThread.avatar} alt={activeThread.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{activeThread.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-purple-200/70 truncate">
                {inVoiceCall
                  ? `Voice call · ${voiceMembers.length} active`
                  : ghostMode
                    ? 'Ghost mode'
                    : activeThread.activeNow
                      ? 'Active now'
                      : 'Offline'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 text-purple-600 dark:text-purple-300">
            <button
              type="button"
              onClick={toggleVoiceCall}
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                inVoiceCall ? 'bg-rose-600 text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title="Voice Call"
            >
              {inVoiceCall ? <PhoneOff className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleVoiceCall}
              className="w-9 h-9 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
              title="Video Call"
            >
              <Video className="w-4 h-4" />
            </button>
            {inVoiceCall && (
              <button
                type="button"
                onClick={() => {
                  setMuted((m) => !m);
                  wsRef.current?.send(JSON.stringify({ type: 'voice_call:toggle_mute' }));
                }}
                className="w-9 h-9 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
              >
                {muted ? <MicOff className="w-4 h-4 text-rose-500" /> : <Mic className="w-4 h-4 text-emerald-500" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMsgSettingsOpen(true)}
              className="w-9 h-9 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
              title="Message Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Locked Chat PIN Gate */}
        {isLocked ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (pinAttempt === (currentUser.appLockPin || '1234')) {
                  setUnlockedThreads((u) => ({ ...u, [activeThread.id]: true }));
                  setPinAttempt('');
                  setPinError(false);
                } else {
                  setPinError(true);
                }
              }}
              className="w-full max-w-xs bg-white dark:bg-slate-900 rounded-2xl p-5 text-center space-y-3 shadow"
            >
              <Lock className="w-7 h-7 mx-auto text-purple-600" />
              <p className="text-sm font-bold">Locked Chat</p>
              <input
                type="password"
                value={pinAttempt}
                onChange={(e) => { setPinAttempt(e.target.value); setPinError(false); }}
                placeholder="Enter PIN"
                className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-center font-mono-nums"
              />
              {pinError && <p className="text-xs text-rose-500">Incorrect PIN</p>}
              <button type="submit" className="w-full h-10 rounded-xl bg-purple-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5">
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock</span>
              </button>
            </form>
          </div>
        ) : (
          <>
            {aiSummary && (
              <div className="mx-3 mt-3 p-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 text-xs space-y-1 shadow-xs">
                <div className="flex items-center justify-between font-bold text-purple-600">
                  <span>Chat Summary</span>
                  <button type="button" onClick={() => setAiSummary(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p>{aiSummary.summary}</p>
              </div>
            )}

            {/* Image 5 Gradient Chat Bubbles */}
            <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[430px]">
              {messages.map((m) => {
                const mine = m.senderAccountId === currentUser.accountId;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed shadow-xs ${
                        mine
                          ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white rounded-br-xs'
                          : 'bg-white/85 dark:bg-white/15 backdrop-blur-xs text-slate-900 dark:text-white rounded-bl-xs'
                      }`}
                    >
                      <p>{m.text}</p>
                      <div className="flex items-center justify-end gap-1 mt-0.5 text-[10px] opacity-70">
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {mine && <CheckCheck className="w-3 h-3" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Image 5 Bottom Input Bar: +, Camera, Gallery, Mic, Aa input, Send */}
            <form onSubmit={sendMessage} className="p-2.5 bg-white/80 dark:bg-black/35 backdrop-blur-md flex items-center gap-2">
              <button type="button" onClick={() => setMsgSettingsOpen(true)} className="w-8 h-8 rounded-full text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5" />
              </button>
              <button type="button" className="hidden sm:flex w-8 h-8 rounded-full text-purple-600 dark:text-purple-300 items-center justify-center shrink-0">
                <Camera className="w-4 h-4" />
              </button>
              <button type="button" className="hidden sm:flex w-8 h-8 rounded-full text-purple-600 dark:text-purple-300 items-center justify-center shrink-0">
                <ImageIcon className="w-4 h-4" />
              </button>
              <button type="button" className="hidden sm:flex w-8 h-8 rounded-full text-purple-600 dark:text-purple-300 items-center justify-center shrink-0">
                <Mic className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Aa"
                className="flex-1 h-10 px-4 rounded-full bg-white/90 dark:bg-white/10 text-xs focus:outline-none"
              />
              <button type="submit" className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white flex items-center justify-center shrink-0" aria-label="Send">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>

      {/* Dedicated Message Settings Sheet */}
      {msgSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" onClick={() => setMsgSettingsOpen(false)}>
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Message Settings</h4>
              <button type="button" onClick={() => setMsgSettingsOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="font-semibold">Secret Ghost Mode</span>
                <input type="checkbox" checked={ghostMode} onChange={onToggleGhostMode} />
              </label>

              <div className="flex items-center justify-between py-1">
                <span className="font-semibold">Chat Theme</span>
                <select
                  value={chatTheme}
                  onChange={(e) => onChangeChatTheme(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
                >
                  {Object.keys(CHAT_THEMES).map((tName) => (
                    <option key={tName} value={tName}>
                      {tName}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleAiSummary();
                  setMsgSettingsOpen(false);
                }}
                disabled={summaryLoading || isLocked}
                className="w-full h-10 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white font-semibold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{summaryLoading ? 'Summarizing...' : 'AI Chat Summary'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
