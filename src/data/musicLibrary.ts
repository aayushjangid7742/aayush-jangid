export interface MusicTrackItem {
  id: string;
  title: string;
  artist: string;
  source: 'Instagram' | 'Snapchat' | 'YouTube';
  bpm: number;
  duration: string;
  cover: string;
  freqBase: number;
}

export const MUSIC_LIBRARY: MusicTrackItem[] = [
  {
    id: 'trk_1',
    title: 'Kesariya Lo-Fi Flip',
    artist: 'Arijit & Pritam Mix',
    source: 'Instagram',
    bpm: 96,
    duration: '0:30',
    cover: '/src/assets/images/reel_latte_art_1796473873546.jpg',
    freqBase: 261.63,
  },
  {
    id: 'trk_2',
    title: 'Velvet Pulse (Beat Drop)',
    artist: 'Meera Beats',
    source: 'Instagram',
    bpm: 124,
    duration: '0:28',
    cover: '/src/assets/images/reel_neon_dance_1796473872837.jpg',
    freqBase: 329.63,
  },
  {
    id: 'trk_3',
    title: 'Punjabi Bassline 26',
    artist: 'Diljit Vibes',
    source: 'Snapchat',
    bpm: 112,
    duration: '0:24',
    cover: '/src/assets/images/feed_street_food_1796473872989.jpg',
    freqBase: 293.66,
  },
  {
    id: 'trk_4',
    title: 'Alpine Horizon (Cinematic)',
    artist: 'Aarav OST',
    source: 'YouTube',
    bpm: 118,
    duration: '1:45',
    cover: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg',
    freqBase: 220.0,
  },
  {
    id: 'trk_5',
    title: 'Midnight Chai Acoustic',
    artist: 'Indie Sessions',
    source: 'YouTube',
    bpm: 88,
    duration: '2:10',
    cover: '/src/assets/images/avatar_creator_two_1796473874169.jpg',
    freqBase: 246.94,
  },
  {
    id: 'trk_6',
    title: 'Snap Streak Pop Bounce',
    artist: 'Studio Remix',
    source: 'Snapchat',
    bpm: 128,
    duration: '0:15',
    cover: '/src/assets/images/avatar_creator_one_1796473873366.jpg',
    freqBase: 349.23,
  },
  {
    id: 'trk_7',
    title: 'Golden Hour Slowed + Reverb',
    artist: 'Reels Trending',
    source: 'Instagram',
    bpm: 92,
    duration: '0:30',
    cover: '/src/assets/images/feed_mountain_sunrise_1796473872720.jpg',
    freqBase: 196.0,
  },
  {
    id: 'trk_8',
    title: 'Street Drumline Cut',
    artist: 'Shorts Creator Audio',
    source: 'YouTube',
    bpm: 132,
    duration: '0:45',
    cover: '/src/assets/images/reel_neon_dance_1796473872837.jpg',
    freqBase: 392.0,
  },
];

export function playTrackPreview(freqBase: number): () => void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return () => {};
    const ctx = new AudioCtx();
    const notes = [freqBase, freqBase * 1.25, freqBase * 1.5, freqBase * 1.25];
    let step = 0;
    const interval = window.setInterval(() => {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[step % notes.length], ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
      step++;
    }, 380);
    return () => {
      window.clearInterval(interval);
      ctx.close().catch(() => {});
    };
  } catch {
    return () => {};
  }
}
