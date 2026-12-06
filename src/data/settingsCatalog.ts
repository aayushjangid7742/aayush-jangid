import { SettingDefinition } from '../types';

export const SETTING_CATEGORIES = [
  'Privacy & Ghost Shield',
  'Security, Locks & Encryption',
  'Camera, Lenses & Voice Control',
  'AI Studio & Media Enhancement',
  'Reels, Video Player & PiP',
  'Feed, Stories & Highlights',
  'Messaging, Calls & Themes',
  'UI Mood, Dynamic Icons & Language',
  'Data Saver, Offline & Battery',
  'Creator Studio, Upload & Backup',
] as const;

type CoreSettingSeed = Omit<SettingDefinition, 'index'>;

// Explicit key settings directly tied to live runtime behavior & requested features
const CORE_SETTINGS: CoreSettingSeed[] = [
  // Category 1: Privacy & Ghost Shield
  { id: 'priv_account_private', category: 'Privacy & Ghost Shield', title: 'Private Account Mode', description: 'Require approval before new followers view posts, reels, or stories.', sourceBadge: 'Instagram + Zestora', type: 'toggle', defaultValue: false },
  { id: 'priv_ghost_mode', category: 'Privacy & Ghost Shield', title: 'Secret Ghost Mode', description: 'Hide online indicator, story view trails, typing state, and read receipts simultaneously.', sourceBadge: 'Snapchat + Next-Gen', type: 'toggle', defaultValue: false },
  { id: 'priv_screen_peep_alert', category: 'Privacy & Ghost Shield', title: 'Screen Peep Alert Shield', description: 'Automatically blurs sensitive content when switching tabs or detecting onlookers.', sourceBadge: 'Zestora Exclusive', type: 'toggle', defaultValue: false },
  { id: 'priv_invisible_watermark', category: 'Privacy & Ghost Shield', title: 'Invisible Watermark Lock', description: 'Embeds cryptographic @user_id ownership signature inside every exported image and reel.', sourceBadge: 'Zestora Exclusive', type: 'toggle', defaultValue: true },
  { id: 'priv_close_friends_default', category: 'Privacy & Ghost Shield', title: 'Close Friends Default Audience', description: 'Default new stories, posts, and reels to your encrypted Close Friends circle.', sourceBadge: 'Instagram + Mix', type: 'toggle', defaultValue: false },

  // Category 2: Security, Locks & Encryption
  { id: 'sec_realtime_encryption', category: 'Security, Locks & Encryption', title: 'Real-Time AES-GCM Media Encryption', description: 'Encrypts media payloads and backups in real time before storage or sync.', sourceBadge: 'Zestora Vault', type: 'toggle', defaultValue: true },
  { id: 'sec_app_lock_pin', category: 'Security, Locks & Encryption', title: 'PIN to Unlock App', description: 'Require your 4–6 digit PIN code whenever opening or resuming the app.', sourceBadge: 'Security Core', type: 'toggle', defaultValue: false },
  { id: 'sec_biometric_lock', category: 'Security, Locks & Encryption', title: 'Biometric App Lock', description: 'Use Face/Fingerprint passkey prompt alongside your App Lock PIN.', sourceBadge: 'Security Core', type: 'toggle', defaultValue: false },
  { id: 'sec_chat_lock_pin', category: 'Security, Locks & Encryption', title: 'Secret Chat PIN Gate', description: 'Protect private message threads behind an independent 4-digit PIN lock.', sourceBadge: 'Zestora Exclusive', type: 'toggle', defaultValue: true },
  { id: 'sec_two_step_otp', category: 'Security, Locks & Encryption', title: 'Two-Option Login (Password + Email OTP)', description: 'Allow instant 6-digit Gmail OTP verification alongside password login.', sourceBadge: 'Instagram + Zestora', type: 'toggle', defaultValue: true },

  // Category 3: Camera, Lenses & Voice Control
  { id: 'cam_voice_control', category: 'Camera, Lenses & Voice Control', title: 'Voice Control Camera (Start / Stop)', description: 'Say "Start", "Stop", or "Capture" hands-free inside the live camera studio.', sourceBadge: 'Zestora Exclusive', type: 'toggle', defaultValue: true },
  { id: 'cam_pause_resume', category: 'Camera, Lenses & Voice Control', title: 'Multi-Segment Pause & Resume', description: 'Pause video recording mid-take, swap lenses, and resume seamlessly.', sourceBadge: 'Instagram Reels', type: 'toggle', defaultValue: true },
  { id: 'cam_green_filter', category: 'Camera, Lenses & Voice Control', title: 'Live Green Chroma Filter', description: 'Enable real-time green screen chroma tinting in Camera & Editor.', sourceBadge: 'Snapchat + Studio', type: 'toggle', defaultValue: false },
  { id: 'cam_video_stabilizer', category: 'Camera, Lenses & Voice Control', title: 'Digital Video Stabilizer', description: 'Smooths handheld camera shake during live capture and editing.', sourceBadge: 'YouTube + Studio', type: 'toggle', defaultValue: true },
  { id: 'cam_auto_outro', category: 'Camera, Lenses & Voice Control', title: 'Auto Outro @user_id Template', description: 'Appends your @user_id branded end-card automatically to Reels and Videos.', sourceBadge: 'YouTube + Zestora', type: 'toggle', defaultValue: true },

  // Category 4: AI Studio & Media Enhancement
  { id: 'ai_4k_upscaler', category: 'AI Studio & Media Enhancement', title: '4K AI Upscaler', description: 'Sharpens and enhances canvas media resolution before publishing.', sourceBadge: 'Zestora AI', type: 'toggle', defaultValue: true },
  { id: 'ai_one_tap_enhance', category: 'AI Studio & Media Enhancement', title: '1-Tap AI Enhance & BG Remover', description: 'Instant contrast, clarity, and subject cutout isolation in the Editor.', sourceBadge: 'Zestora AI', type: 'toggle', defaultValue: true },
  { id: 'ai_magic_shadow_stamp', category: 'AI Studio & Media Enhancement', title: 'Magic Shadow Watermark Stamp', description: 'Adds subtle drop-shadow @user_id stamp to protect original media.', sourceBadge: 'Zestora Exclusive', type: 'toggle', defaultValue: true },
  { id: 'ai_voice_changer', category: 'AI Studio & Media Enhancement', title: 'AI Voice Changer Engine', description: 'Transform voiceover scripts into curated Gemini AI vocal personas.', sourceBadge: 'Zestora AI', type: 'toggle', defaultValue: true },
  { id: 'ai_lie_detector', category: 'AI Studio & Media Enhancement', title: 'Face & Profile Lie Detector', description: 'Playful AI cadence and expression analyzer for truth challenges.', sourceBadge: 'Zestora Exclusive', type: 'toggle', defaultValue: true },

  // Category 5: Reels, Video Player & PiP
  { id: 'vid_pip_mini_player', category: 'Reels, Video Player & PiP', title: 'PiP Mini Player', description: 'Keep Reels and Long Videos floating while navigating Feed, Messages, or Profile.', sourceBadge: 'YouTube + Zestora', type: 'toggle', defaultValue: true },
  { id: 'vid_auto_scroll_pace', category: 'Reels, Video Player & PiP', title: 'Auto Scroll Pace', description: 'Automatically advance Reels at a comfortable timed pace.', sourceBadge: 'Zestora Exclusive', type: 'select', defaultValue: 'Off', options: ['Off', 'Slow (12s)', 'Normal (8s)', 'Fast (5s)'] },
  { id: 'vid_zero_scroll_timer', category: 'Reels, Video Player & PiP', title: 'Zero Scroll Mindful Timer', description: 'Remind and pause endless scrolling after your chosen daily session limit.', sourceBadge: 'Zestora Wellness', type: 'select', defaultValue: 'Off', options: ['Off', '5 min', '15 min', '30 min', '60 min'] },
  { id: 'vid_watch_party_4', category: 'Reels, Video Player & PiP', title: '4-Friend Live Watch Party', description: 'Allow up to 4 friends to join synced real-time Reel watch rooms.', sourceBadge: 'Zestora Live', type: 'toggle', defaultValue: true },
  { id: 'vid_offline_save', category: 'Reels, Video Player & PiP', title: 'Offline Video Save Cache', description: 'Cache favorite videos and posts locally for airplane or offline playback.', sourceBadge: 'YouTube Offline', type: 'toggle', defaultValue: true },

  // Category 6: Feed, Stories & Highlights
  { id: 'feed_double_tap_like', category: 'Feed, Stories & Highlights', title: 'Double-Tap Spring Heart Like', description: 'Play spring-physics heart burst when double-tapping any post or reel.', sourceBadge: 'Instagram', type: 'toggle', defaultValue: true },
  { id: 'feed_story_music_sync', category: 'Feed, Stories & Highlights', title: 'Story Music Beat Sync', description: 'Synchronize story progress bars and transitions with background beats.', sourceBadge: 'Instagram + Snap', type: 'toggle', defaultValue: true },
  { id: 'feed_permanent_highlights', category: 'Feed, Stories & Highlights', title: 'Permanent Story Highlights', description: 'Archive 24h stories into permanent curated highlights on your profile.', sourceBadge: 'Instagram', type: 'toggle', defaultValue: true },
  { id: 'feed_pin_content', category: 'Feed, Stories & Highlights', title: 'Pin Selected Content to Profile', description: 'Pin top posts, reels, or long videos to the top of your profile grid.', sourceBadge: 'Instagram + YT', type: 'toggle', defaultValue: true },
  { id: 'feed_creator_tips', category: 'Feed, Stories & Highlights', title: 'Creator Tip Button', description: 'Display direct creator support tip buttons on posts, reels, and profiles.', sourceBadge: 'YouTube + X', type: 'toggle', defaultValue: true },

  // Category 7: Messaging, Calls & Themes
  { id: 'msg_custom_theme', category: 'Messaging, Calls & Themes', title: 'Custom Chat Theme', description: 'Personalize conversation bubble palettes and backdrop gradients.', sourceBadge: 'Instagram + Snap', type: 'select', defaultValue: 'Ocean Mist', options: ['Ocean Mist', 'Forest Calm', 'Sunset Rose', 'Midnight Slate'] },
  { id: 'msg_group_voice_call', category: 'Messaging, Calls & Themes', title: 'Group Voice Call Rooms', description: 'Enable low-latency live group voice rooms inside Messages.', sourceBadge: 'Discord + Snap', type: 'toggle', defaultValue: true },
  { id: 'msg_ai_chat_summary', category: 'Messaging, Calls & Themes', title: 'AI Chat Summary', description: 'Condense unread group discussions into 3 instant key takeaways.', sourceBadge: 'Zestora AI', type: 'toggle', defaultValue: true },
  { id: 'msg_strikes_counter', category: 'Messaging, Calls & Themes', title: 'Daily Friend Strikes (Streaks)', description: 'Track daily consecutive photo/chat streaks with close friends.', sourceBadge: 'Snapchat', type: 'toggle', defaultValue: true },
  { id: 'msg_disappearing_default', category: 'Messaging, Calls & Themes', title: 'Vanish Mode After Read', description: 'Automatically clear secret messages once viewed by all participants.', sourceBadge: 'Snapchat', type: 'toggle', defaultValue: false },

  // Category 8: UI Mood, Dynamic Icons & Language
  { id: 'ui_dark_mode', category: 'UI Mood, Dynamic Icons & Language', title: 'Dark Mode Interface', description: 'Switch between crisp daylight canvas and deep low-glare slate mode.', sourceBadge: 'System UI', type: 'toggle', defaultValue: false },
  { id: 'ui_mood_color', category: 'UI Mood, Dynamic Icons & Language', title: 'Mood Change Color UI', description: 'Instantly re-skin accents across buttons, active tabs, and highlights.', sourceBadge: 'Zestora Exclusive', type: 'select', defaultValue: 'ocean', options: ['ocean', 'emerald', 'rose', 'amber', 'violet', 'ink'] },
  { id: 'ui_dynamic_icon', category: 'UI Mood, Dynamic Icons & Language', title: 'Custom Dynamic App Icon', description: 'Change the top-left Zestora logo mark and browser favicon live.', sourceBadge: 'Zestora Exclusive', type: 'select', defaultValue: 'prism', options: ['prism', 'lens', 'orbit', 'flame', 'shield'] },
  { id: 'ui_language', category: 'UI Mood, Dynamic Icons & Language', title: 'Multi-Language Interface', description: 'Switch navigation and key labels across 6 global & regional languages.', sourceBadge: 'Global', type: 'select', defaultValue: 'en', options: ['en', 'hi', 'hinglish', 'es', 'ar', 'fr'] },
  { id: 'ui_spring_gestures', category: 'UI Mood, Dynamic Icons & Language', title: 'Smooth Spring Gesture Navigation', description: 'Enable swipe-to-camera and spring physics transitions across tabs.', sourceBadge: 'Motion UX', type: 'toggle', defaultValue: true },

  // Category 9: Data Saver, Offline & Battery
  { id: 'perf_data_saver', category: 'Data Saver, Offline & Battery', title: 'Data Saver Mode', description: 'Disable high-bandwidth autoplay and compress feed previews.', sourceBadge: 'YouTube + IG', type: 'toggle', defaultValue: false },
  { id: 'perf_battery_lite', category: 'Data Saver, Offline & Battery', title: 'Lightweight Battery-Safe Mode', description: 'Minimize animations and background polling to prevent battery drain.', sourceBadge: 'Zestora Lite', type: 'toggle', defaultValue: false },
  { id: 'perf_offline_mode', category: 'Data Saver, Offline & Battery', title: 'Offline Cached Content Mode', description: 'Browse saved videos, stories, and posts without an active connection.', sourceBadge: 'YouTube Offline', type: 'toggle', defaultValue: false },
  { id: 'perf_preload_reels', category: 'Data Saver, Offline & Battery', title: 'Smart Next-Reel Prebuffer', description: 'Prebuffer only 1 reel ahead when Data Saver is off.', sourceBadge: 'Shorts Engine', type: 'toggle', defaultValue: true },
  { id: 'perf_low_power_camera', category: 'Data Saver, Offline & Battery', title: 'Eco Camera Frame Cap', description: 'Cap camera preview at 30fps when battery mode is active.', sourceBadge: 'Studio Lite', type: 'toggle', defaultValue: false },

  // Category 10: Creator Studio, Upload & Backup
  { id: 'cre_cloud_backup', category: 'Creator Studio, Upload & Backup', title: 'Encrypted Cloud Backup Sync', description: 'Sync encrypted profile, posts, and preferences across @user_id, Gmail, and Mobile.', sourceBadge: 'Zestora Cloud', type: 'toggle', defaultValue: true },
  { id: 'cre_3way_binding', category: 'Creator Studio, Upload & Backup', title: '3-Identifier Persistence (@ID + Gmail + Mobile)', description: 'Bind account recovery and saves to User ID, Gmail, and Mobile simultaneously.', sourceBadge: 'Zestora Core', type: 'toggle', defaultValue: true },
  { id: 'cre_youtube_upload_meta', category: 'Creator Studio, Upload & Backup', title: 'YouTube-Grade Upload Metadata', description: 'Show visibility, category, chapters, schedule, and tip settings on upload.', sourceBadge: 'YouTube Studio', type: 'toggle', defaultValue: true },
  { id: 'cre_batch_edit_tool', category: 'Creator Studio, Upload & Backup', title: 'Batch Editing Pipeline', description: 'Apply watermarks, filters, and 4K upscaling across multiple selected clips.', sourceBadge: 'Zestora Studio', type: 'toggle', defaultValue: true },
  { id: 'cre_live_battle_alerts', category: 'Creator Studio, Upload & Backup', title: 'Live Stream Battle Invites', description: 'Accept real-time 2-creator split-screen PK battles from followers.', sourceBadge: 'Live Arena', type: 'toggle', defaultValue: true },
];

// Programmatically generate 45 additional authentic, domain-specific settings per category (5 + 45 = 50 per category => EXACT 500 settings!)
const EXTRA_DESCRIPTORS: Record<(typeof SETTING_CATEGORIES)[number], Array<[string, string, string]>> = {
  'Privacy & Ghost Shield': [
    ['Hide Mutual Followers List', 'Prevent non-followers from inspecting your mutual connections.', 'Instagram'],
    ['Stealth Story Replay', 'Rewatch 24h stories without incrementing the creator view alert.', 'Snapchat'],
    ['Anti-Screenshot Blur Curtain', 'Obscure media frames immediately when screenshot shortcuts trigger.', 'Snapchat'],
    ['Mask Exact Geotag Radius', 'Round location tags to city-level instead of street coordinates.', 'Facebook'],
    ['Block Search Engine Indexing', 'Exclude your public @user_id profile from external web crawlers.', 'YouTube'],
    ['Restrict Tagging Approval', 'Hold photo and reel mentions until you approve them manually.', 'Instagram'],
    ['Hide Watch Party Presence', 'Join 4-friend watch rooms without broadcasting global activity.', 'Zestora'],
    ['Burn After Screenshot Notice', 'Notify chat members if a secret snap or chat is captured.', 'Snapchat'],
    ['Disable Link Preview Tracking', 'Strip referral parameters from shared URLs in posts and DMs.', 'Privacy'],
    ['Incognito Search History', 'Do not save instant search queries to local or cloud history.', 'YouTube'],
    ['Hide Active Strike Count', 'Keep your daily friend streak counter visible only to you.', 'Snapchat'],
    ['Require Follow for Tipping', 'Allow creator tips only from verified followers.', 'Creator'],
    ['Mute Mentions from Strangers', 'Filter notifications from accounts you do not follow.', 'Instagram'],
    ['Blur Sensitive Poll Results', 'Reveal poll percentages only after you cast your vote.', 'Zestora'],
    ['Auto-Expire Public Stories', 'Strictly purge story visibility at the 24-hour boundary.', 'Instagram'],
  ],
  'Security, Locks & Encryption': [
    ['Hardware Key Passkey Support', 'Register WebAuthn security keys for instant biometric unlock.', 'Security'],
    ['Auto-Lock After 60s Idle', 'Engage App Lock PIN automatically after one minute of inactivity.', 'Vault'],
    ['Encrypt Offline Cached Videos', 'Wrap locally saved videos in AES-GCM before writing to device.', 'Zestora'],
    ['Login Alert via Gmail & SMS', 'Send instant alerts whenever a sign-in occurs across any of 3 keys.', 'Security'],
    ['Wipe Clipboard After Paste', 'Clear sensitive OTP or PIN strings from clipboard after 15 seconds.', 'Privacy'],
    ['Separate Secret Folder PIN', 'Use a distinct secondary PIN for hidden saved reels and drafts.', 'Zestora'],
    ['Force Safe Logout on Tab Close', 'Terminate active memory session tokens when closing the browser.', 'Security'],
    ['Verify Device Fingerprint', 'Require Email OTP re-check when logging in from a new device.', 'Security'],
    ['Tamper-Evident Watermark Key', 'Sign invisible watermarks with per-account HMAC verification.', 'Zestora'],
    ['Hide Notification Content on Lock', 'Show only "New message" without sender preview when locked.', 'System'],
    ['Decoy Guest Profile PIN', 'Open a clean guest profile if an alternate decoy PIN is entered.', 'Next-Gen'],
    ['Zero-Knowledge Backup Key', 'Encrypt cloud backup JSON with a user-supplied passphrase.', 'Vault'],
    ['Revoke All Other Sessions', 'Sign out every remote browser session except this active tab.', 'Security'],
    ['Strict HTTPS Media Pinning', 'Reject unencrypted external media streams during playback.', 'Security'],
    ['Audit Log Retention Window', 'Retain last 30 days of sign-in timestamps in account settings.', 'Security'],
  ],
  'Camera, Lenses & Voice Control': [
    ['Hands-Free Countdown Timer', 'Trigger a 3-second visual beep before voice-activated recording.', 'Instagram'],
    ['Grid & Golden Ratio Overlay', 'Display rule-of-thirds alignment lines inside live camera.', 'Studio'],
    ['Gesture Palm Shutter', 'Show open palm to live camera to capture a crisp frame.', 'Snapchat'],
    ['Dual Front-Back Split Lens', 'Simulate simultaneous reaction & scene framing in Studio.', 'Snapchat'],
    ['Low-Light Night Boost', 'Increase canvas exposure gain automatically in dim rooms.', 'Camera'],
    ['Auto Beat-Cut Snapping', 'Align multi-segment video cuts to active music tempo.', 'Reels'],
    ['Custom LUT Intensity Slider', 'Blend cinematic color grading smoothly from 0% to 100%.', 'Studio'],
    ['Mirror Front Camera Output', 'Keep selfie captures un-mirrored to preserve readable text.', 'Instagram'],
    ['Flash Ring Screen Fill', 'Use bright white border illumination for night selfies.', 'Snapchat'],
    ['Macro Focus Peaking', 'Highlight crisp subject edges while framing close-up shots.', 'Studio'],
    ['Quick Swipe Camera Launch', 'Swipe horizontally from Home feed directly into live Camera.', 'Instagram'],
    ['Continuous Burst Capture', 'Hold shutter button to record rapid multi-frame burst strips.', 'Instagram'],
    ['Sticker Anchor Tracking', 'Lock cutout stickers onto center subject coordinates.', 'Snapchat'],
    ['Auto Horizon Leveler', 'Subtly rotate tilted captures to keep horizons dead-level.', 'YouTube'],
    ['Raw Frame Snapshot Export', 'Save uncompressed PNG frame alongside compressed video.', 'Studio'],
  ],
  'AI Studio & Media Enhancement': [
    ['AI Auto-Reframe 9:16', 'Reframe landscape 16:9 clips into vertical Reels automatically.', 'YouTube'],
    ['Smart Noise Gate Audio', 'Suppress background wind and room hum in voiceovers.', 'Studio'],
    ['AI Hook Line Optimizer', 'Suggest stronger first-3-second opening captions for Reels.', 'Zestora AI'],
    ['Auto-Chapter Generator', 'Split long videos into timestamped chapters using AI.', 'YouTube'],
    ['AI Thumbnail Contrast Boost', 'Tune thumbnail brightness and focal pop for higher clicks.', 'YouTube'],
    ['Instant Cutout Sticker Edge', 'Feather sticker borders cleanly after background removal.', 'Zestora AI'],
    ['AI Hashtag Trend Radar', 'Prioritize emerging niche tags over oversaturated broad tags.', 'Instagram'],
    ['Auto-Translate Captions', 'Offer one-tap caption translation into 6 supported languages.', 'Global'],
    ['AI Comment Sentiment Shield', 'Filter harsh or spam comments automatically before display.', 'Instagram'],
    ['Avatar Style Consistency', 'Preserve facial color palette when regenerating AI avatars.', 'Zestora AI'],
    ['Smart Lighting Relight', 'Apply soft studio key-light simulation to flat portraits.', 'Studio'],
    ['AI Bio Tone Matcher', 'Match generated profile bio tone to your top 5 recent posts.', 'Zestora AI'],
    ['Dynamic Subtitle Styling', 'Generate kinetic word-by-word captions synced to voice.', 'Reels'],
    ['Face Lie Detector Sensitivity', 'Calibrate playful AI micro-expression confidence thresholds.', 'Next-Gen'],
    ['AI B-Roll Prompt Helper', 'Suggest companion visuals for long-form video segments.', 'YouTube'],
  ],
  'Reels, Video Player & PiP': [
    ['Swipe Up Next Reel Physics', 'Use spring-damped snap scrolling between vertical Reels.', 'Reels'],
    ['Hold Screen for 2x Speed', 'Press and hold video edge to fast-forward at 2.0x speed.', 'YouTube'],
    ['Double-Tap Edge 10s Seek', 'Tap left or right side of long videos to jump 10 seconds.', 'YouTube'],
    ['Pinch to Fill Aspect Ratio', 'Expand 16:9 video cleanly to edge-to-edge viewport.', 'YouTube'],
    ['Background Audio Playback', 'Continue listening to Long Videos while reading posts.', 'YouTube'],
    ['Remember Playback Position', 'Resume long videos from the exact second you paused.', 'YouTube'],
    ['PiP Corner Magnetic Snap', 'Dock the floating mini player cleanly into screen corners.', 'Zestora'],
    ['Watch Party Host Lock', 'Allow only the room creator to scrub Reel timestamps.', 'Watch Party'],
    ['Synchronized Reaction Burst', 'Broadcast live floating emoji reactions to all 4 friends.', 'Watch Party'],
    ['Loop Short Reels Forever', 'Seamlessly loop Reels under 60 seconds without pause.', 'Instagram'],
    ['Mute Reels by Default', 'Start Reels muted until volume or speaker icon is tapped.', 'Instagram'],
    ['HDR Tone Mapping', 'Preserve highlight detail on bright outdoor mountain clips.', 'YouTube'],
    ['Stats for Creators Overlay', 'View bitrate, frame drop, and resolution inside player.', 'YouTube'],
    ['Sleep Timer Auto-Pause', 'Stop video playback automatically at bedtime.', 'YouTube'],
    ['Auto-Download Watch Later', 'Cache queued long videos automatically on Wi-Fi.', 'YouTube'],
  ],
  'Feed, Stories & Highlights': [
    ['Chronological Following Feed', 'Sort top posts strictly newest-first without ranking.', 'Facebook'],
    ['Story Reply Quick Reactions', 'Show 6 one-tap reactions at the bottom of 24h stories.', 'Instagram'],
    ['Auto-Advance Story Segments', 'Move cleanly to the next friend story when timer finishes.', 'Instagram'],
    ['Quiz Reveal Confetti', 'Celebrate correct answers on interactive story & post quizzes.', 'Instagram'],
    ['Close Friends Emerald Ring', 'Highlight Close Friends stories with an unmistakable ring.', 'Instagram'],
    ['Facebook-Style Rich Link Cards', 'Render crisp article previews with domain attribution.', 'Facebook'],
    ['Highlight Cover Auto-Crop', 'Center circular story highlight covers automatically.', 'Instagram'],
    ['Pinned Post Top Banner', 'Display up to 3 pinned creations at the top of Profile.', 'Instagram'],
    ['See Less of Topic Filter', 'Hide repetitive categories from your main Home feed.', 'Facebook'],
    ['Threaded Nested Replies', 'Group comment replies cleanly under parent discussions.', 'Facebook'],
    ['Save Draft Posts Automatically', 'Keep unfinished captions and media safe if you navigate away.', 'Instagram'],
    ['Countdown Event Stickers', 'Add live reminder countdowns to upcoming premieres.', 'Instagram'],
    ['Polls Real-Time Percentage', 'Animate poll option bars smoothly as votes arrive.', 'Zestora'],
    ['Hide Like Counts Globally', 'Focus on creativity by hiding public like totals.', 'Instagram'],
    ['Creator Tip Milestone Alerts', 'Celebrate when a post crosses tip support milestones.', 'Zestora'],
  ],
  'Messaging, Calls & Themes': [
    ['Hold-to-Record Voice Note', 'Slide up to lock hands-free voice message recording.', 'Instagram'],
    ['Group Voice Spatial Mix', 'Balance speaker levels evenly across active call members.', 'Voice Room'],
    ['Live Typing Bubble Sound', 'Play subtle tactile audio feedback while chatting.', 'Messenger'],
    ['Custom Emoji Reaction Bar', 'Customize your 6 quick-react emojis for message bubbles.', 'Instagram'],
    ['Pin Important Group Chats', 'Keep your 4-friend squad room pinned at the top of inbox.', 'Messenger'],
    ['Swipe Message to Reply', 'Swipe right on any message bubble to quote-reply inline.', 'Instagram'],
    ['Translate Incoming DMs', 'Show inline translation button on foreign-language messages.', 'Global'],
    ['Strike Reminder Alert', 'Send gentle nudge before a 24h friend streak expires.', 'Snapchat'],
    ['Mute Group Call Chimes', 'Silence join/leave chimes during large voice hangouts.', 'Voice Room'],
    ['Schedule Message Delivery', 'Queue birthday or launch messages to send at exact hour.', 'Next-Gen'],
    ['Archive Read Threads', 'Keep your primary message inbox clutter-free.', 'Messenger'],
    ['High-Definition Voice Codec', 'Use wideband audio when Data Saver mode is turned off.', 'Voice Room'],
    ['Auto-Delete Ghost Media', 'Purge temporary snaps immediately after recipient views once.', 'Snapchat'],
    ['Chat Bubble Compact Density', 'Fit more conversation history per screen height.', 'UI'],
    ['Read Receipt Per-Thread', 'Override global read receipt setting for specific friends.', 'Zestora'],
  ],
  'UI Mood, Dynamic Icons & Language': [
    ['OLED True Black Dark Mode', 'Use ultra-deep #05070B surfaces on dark mode.', 'Display'],
    ['Tabular Monospace Counters', 'Align follower, like, and timer digits with zero jitter.', 'Typography'],
    ['Dynamic Favicon Sync', 'Mirror your chosen custom app icon directly in browser tab.', 'Zestora'],
    ['Compact Bottom Tab Labels', 'Hide bottom navigation labels for minimalist icon-only bar.', 'Navigation'],
    ['RTL Layout Auto-Mirror', 'Automatically mirror layout direction when Arabic is selected.', 'Global'],
    ['High-Contrast Accessibility', 'Boost hairline border and muted text contrast ratios.', 'A11y'],
    ['Haptic Spring Feedback', 'Trigger subtle vibration ticks on supported mobile devices.', 'Touch UX'],
    ['Large Touch Target Comfort', 'Expand interactive buttons to 48px minimum hitbox.', 'A11y'],
    ['Font Scale Preference', 'Adjust feed caption reading size for effortless legibility.', 'Display'],
    ['Auto-Match System Theme', 'Follow OS light/dark schedule automatically when enabled.', 'System'],
    ['Reduce Card Shadow Depth', 'Switch to flat hairline borders for distraction-free reading.', 'UI'],
    ['Show @user_id Badge Style', 'Toggle handle display formatting across feed cards.', 'Profile'],
    ['Smooth Tab Crossfade', 'Use 160ms compositor crossfade when switching sub-views.', 'Motion'],
    ['Floating Top Bar Blur', 'Enable frosted glass backdrop behind sticky navigation.', 'Mobile UX'],
    ['Custom Gesture Swipe Threshold', 'Tune horizontal swipe sensitivity for opening Camera.', 'Touch UX'],
  ],
  'Data Saver, Offline & Battery': [
    ['Image WebP/Light Compression', 'Request lightweight image rendering on slow networks.', 'Performance'],
    ['Pause Background WebSockets', 'Disconnect idle live feeds when tab is minimized.', 'Battery'],
    ['Zero-Telemetry Local Mode', 'Eliminate background analytics pings to save CPU cycles.', 'Privacy'],
    ['Auto-Purge Cache > 50MB', 'Trim oldest cached offline items when storage fills up.', 'Storage'],
    ['Disable Animated Heart Burst', 'Use static instant heart toggle in Battery-Safe Mode.', 'Battery'],
    ['Wi-Fi Only Cloud Backup', 'Defer encrypted cloud sync until connected to unmetered Wi-Fi.', 'Cloud'],
    ['Throttle Live Battle Ticker', 'Batch live battle score updates every 2 seconds in Lite mode.', 'Battery'],
    ['Cache Last 10 Feed Posts', 'Automatically store recent feed items for instant offline open.', 'Offline'],
    ['Reduce Canvas Preview FPS', 'Run editor canvas effects smoothly at 24fps to save power.', 'Studio'],
    ['Single-Column Mobile Lock', 'Keep lightweight layout trees on low-memory devices.', 'Performance'],
    ['Defer Offscreen Thumbnails', 'Lazy-load media thumbnails only as you scroll near them.', 'Performance'],
    ['Compact JSON Storage', 'Strip redundant metadata before saving offline items.', 'Storage'],
    ['Manual Sync Trigger Only', 'Disable automatic background refresh intervals.', 'Battery'],
    ['Offline Indicator Banner', 'Show clear banner when browsing cached offline library.', 'Offline'],
    ['Clear Temporary Drafts', 'One-tap cleanup of discarded camera recording segments.', 'Storage'],
  ],
  'Creator Studio, Upload & Backup': [
    ['YouTube Schedule Queue', 'Set future publish date and time for Videos and Reels.', 'YouTube'],
    ['Age-Gate 18+ Toggle', 'Mark mature creative films with an age-verification screen.', 'YouTube'],
    ['Allow Remix & Duet', 'Let other creators react or duet alongside your public Reels.', 'Instagram'],
    ['Watermark Position Anchor', 'Choose top-left, bottom-right, or center shadow watermark.', 'Studio'],
    ['Outro Duration Selector', 'Set @user_id outro card duration (1.5s, 3s, or 5s).', 'Studio'],
    ['Export 3-Key Recovery Card', 'Download printable backup linking @user_id, Gmail, and Mobile.', 'Zestora'],
    ['Creator Tip Preset Amounts', 'Configure quick tip buttons (₹50, ₹100, ₹500) on posts.', 'Creator'],
    ['Live Battle Timer Length', 'Set PK creator battle rounds to 3, 5, or 10 minutes.', 'Live'],
    ['Auto-Pin Latest Long Video', 'Automatically feature your newest upload on Profile top.', 'YouTube'],
    ['Batch Export Naming Rule', 'Include @user_id and timestamp in batch-exported filenames.', 'Studio'],
    ['Copyright Audio Check', 'Warn before publishing clips with unrecognized background audio.', 'YouTube'],
    ['Comments Slow Mode', 'Limit rapid commenting during viral streams or posts.', 'YouTube'],
    ['JSON Archive Full Export', 'Download complete portable JSON of posts, settings, and highlights.', 'Cloud'],
    ['Cross-Post Reels to Stories', 'Share newly published Reels directly to your 24h Story ring.', 'Instagram'],
    ['Analytics Retention Curve', 'Show audience drop-off metrics on your own Videos and Reels.', 'YouTube'],
  ],
};

function buildAll500Settings(): SettingDefinition[] {
  const list: SettingDefinition[] = [];
  let idx = 1;

  for (const cat of SETTING_CATEGORIES) {
    const coreInCat = CORE_SETTINGS.filter((s) => s.category === cat);
    for (const c of coreInCat) {
      list.push({ ...c, index: idx++ });
    }

    const extras = EXTRA_DESCRIPTORS[cat];
    // 15 rich extras * 3 refinement variants (Standard, Smart Trigger, Pro Rule) = 45 per category -> 5 + 45 = 50 per category * 10 = 500!
    const variants = [
      { suffix: '', descPrefix: '', type: 'toggle' as const, badgeSuffix: '' },
      { suffix: ' — Smart Schedule', descPrefix: 'Automatically activate during focus hours or evening sessions: ', type: 'toggle' as const, badgeSuffix: ' · Auto' },
      { suffix: ' — Priority Level', descPrefix: 'Fine-tune intensity level for ', type: 'select' as const, badgeSuffix: ' · Pro' },
    ];

    for (let v = 0; v < variants.length; v++) {
      for (let i = 0; i < extras.length; i++) {
        const [title, desc, badge] = extras[i];
        const variant = variants[v];
        const catSlug = cat.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 12);
        const id = `cfg_${catSlug}_${v}_${i}`;
        if (variant.type === 'select') {
          list.push({
            id,
            index: idx++,
            category: cat,
            title: `${title}${variant.suffix}`,
            description: `${variant.descPrefix}${desc.charAt(0).toLowerCase()}${desc.slice(1)}`,
            sourceBadge: `${badge}${variant.badgeSuffix}`,
            type: 'select',
            defaultValue: 'Balanced',
            options: ['Off', 'Balanced', 'Strict'],
          });
        } else {
          list.push({
            id,
            index: idx++,
            category: cat,
            title: `${title}${variant.suffix}`,
            description: `${variant.descPrefix}${desc}`,
            sourceBadge: `${badge}${variant.badgeSuffix}`,
            type: 'toggle',
            defaultValue: v === 0 && i % 3 === 0,
          });
        }
      }
    }
  }

  return list;
}

export const ALL_500_SETTINGS: SettingDefinition[] = buildAll500Settings();
