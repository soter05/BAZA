# Project memory

## Product intent & audience

- Real-time chat application built with Vite + React, connected to the user's personal Supabase project (`jaehahpwqkzggyasbjja`).
- Core features: text messaging; photo/video messaging (jpg, png, gif, webp; mp4, webm, mov); voice messages; Telegram-style circular video notes; members list with live online status.
- Users are authenticated Supabase users; messages support media with or without text captions.

## Brand personality & voice

- Not yet specified; no explicit brand direction given.

## Visual design & UX direction

- Chat layout: message bubbles with media inline; images click-to-enlarge (full-screen); videos use HTML5 `<video controls playsinline>`; media-only messages allowed.
- Chat input bar: attachment control with photo/video pickers, plus mic button and a video-note control that opens a recorder overlay instead of a file picker.
- Upload flow: "Uploading..." state; optional caption; removable attachment before send.
- Voice recording UX: input bar transforms into a recording indicator — red pulsing dot, live timer (m:ss), trash/cancel and checkmark/send buttons.
- Voice message rendering: compact player in bubble — round play/pause button, progress bar, duration shown as current over total.
- Video note recording UX: compact overlay with large circular mirrored (selfie) camera preview, circular progress ring filling over 60s (turns red near limit, auto-stop at 60s), live timer with red dot, cancel and send buttons; recording/upload errors surfaced clearly to the user.
- Video note rendering: perfect circle bubble (rounded-full, aspect-square, object-cover), no player bars; tap to play/pause, duration badge when paused, mute/unmute control while playing.
- Members list: header member count is a clickable button that also shows online count; opens a slide-in drawer listing all profiles, green "Online" dot/label for present users, online users sorted first; closes on Escape or outside click.
- Graceful permission-denied messaging for mic/camera.
- Patterns to preserve: inline media in bubbles, circular styling for video notes, clean minimal recorder indicators, drawer-over-modal for member lists, append-without-flicker for incoming messages (no re-render churn when polling finds nothing new).

## Decisions, constraints & rationale

- Supabase credentials in `.env` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`); client initialized from there.
- All media uploads (images, videos, audio, video notes) go to public Supabase Storage bucket `chat-media` with unique filenames under per-user folders (`user_id/…`) to prevent overwrites; uploads are skipped when the recorded Blob is empty, with a visible error instead.
- `messages.media_type` values: `'text'`, `'image'`, `'video'`, `'voice'`, `'video_note'`; check constraint applied via migration to live DB.
- `duration` column on `messages` so players can show clip length immediately.
- Realtime on `messages`: `REPLICA IDENTITY FULL` and publication membership were re-applied and verified live on the connected DB after user reported refresh-required delivery; frontend uses `supabase.channel('public:messages')` with `postgres_changes` INSERT handler — malformed payloads ignored, dedupe by message id before append, auto-scroll to bottom, connection-drop logging.
- Fallback polling added (user-requested): every 2s while tab is visible, fetch messages created after the latest held timestamp and append only missing ones; no DOM changes when nothing new — no flicker.
- Video-note recorder: dynamic MIME detection (`video/webm;codecs=vp8,opus` → `video/webm` → `video/mp4` → plain `new MediaRecorder(stream)` fallback for iOS Safari); `start(250)` timesliced chunk capture so quick stops don't lose data; all camera/mic tracks stopped on send/cancel via `getTracks().forEach(track => track.stop())`; correct content-type on upload.
- Voice recording via MediaRecorder + `getUserMedia`; audio formats depend on browser support (.webm/.ogg/.mp4); video notes recorded at 480×480, front camera (`facingMode: 'user'`, mirrored preview), max 60 seconds.
- Presence: Supabase Realtime Presence (`channel.track(...)`) on a shared channel drives online status in the members drawer.
- RLS: authenticated users only; users send messages only as themselves; upload/view policies on storage bucket.
- Signup trigger creates a `profiles` row; `profiles` and `messages` created in earlier migration.
- Master idempotent SQL script at `supabase/sql/full_setup_script.sql` kept in sync with live DB (tables, media columns incl. `duration` + media types, policies, profile trigger, Realtime publication, bucket).

## Open questions & assumptions

- Assumed anon key + RLS policies are sufficient (no custom auth beyond Supabase auth).
- Public bucket chosen per request; assume public read of media URLs is acceptable.
- No file-size limits yet; video notes capped at 60s by design; no limit on media count per message.
- Realtime delivery issue reported fixed after DB verification + frontend dedupe + polling fallback; verify end-to-end with two browser windows and confirm polling causes no visible flicker.
- Presence and video-note recording not fully exercised end-to-end — verify with two browser windows (green dots) and a real device (camera/mic behavior).
- Brand/visual identity details still unspecified.