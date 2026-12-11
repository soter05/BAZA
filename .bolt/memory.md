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
- Video note rendering: perfect circle bubble (rounded-full, aspect-square, object-cover), no player bars; tap to play/pause, duration badge when paused, mute/unmute control while playing.
- Video-note failure diagnostics: if `media_url` missing or `<video>` errors, bubble shows the exact reason ("Video note: missing URL" or playback error code) instead of a generic "unavailable" placeholder.
- Members list: header member count is a clickable button showing online count; opens slide-in drawer, green "Online" dot/label, online users first; closes on Escape or outside click.
- Graceful permission-denied messaging for mic/camera.
- Patterns to preserve: inline media in bubbles, circular styling for video notes, clean minimal recorder indicators, drawer-over-modal for member lists, append-without-flicker message handling.

## Decisions, constraints & rationale

- Supabase credentials in `.env` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`); client initialized from there.
- All media uploads go to public Supabase Storage bucket `chat-media` with unique filenames under per-user folders (`user_id/…`); empty-Blob uploads skipped with visible error.
- `messages.media_type` values: `'text'`, `'image'`, `'video'`, `'voice'`, `'video_note'` (check constraint applied via migration); `duration` column lets players show clip length immediately.
- Realtime on `messages`: `REPLICA IDENTITY FULL` + publication membership verified live on DB; frontend uses `supabase.channel('public:messages')` with `postgres_changes` INSERT handler — malformed payloads ignored, dedupe by message id, auto-scroll, connection-drop logging.
- Fallback polling (user-requested): every 2s while tab visible, fetch messages newer than latest held timestamp, append only missing ones; no DOM churn when nothing new.
- Video-note recorder rebuilt after black-circle/frozen-timer bug:
  - `getUserMedia({ video: { facingMode }, audio: true })` only — no forced exact-square constraints; fallback to `{ video: true, audio: true }`.
  - Preview via `srcObject` with `autoPlay playsInline muted` + explicit `await video.play()`; MediaRecorder started only after stream is live.
  - Dynamic MIME detection with timesliced `start(250)`; timer starts only inside `mediaRecorder.onstart`.
  - Camera-flip stops all tracks and old recorder before switching; front camera mirrored, rear un-mirrored.
  - getUserMedia/MediaRecorder errors rendered inside the circle UI for on-device debugging.
- Root cause of "Video note unavailable" (verified live in DB): bucket config was already fine (`allowed_mime_types` null, no size limit — no migration needed) and stored WebM files were valid with correct `media_url`. Actual failure was playback: WebM doesn't decode in Safari/iOS Safari. Fix: recorder now prefers **MP4** (`video/mp4`) when supported — universally playable — falling back to WebM only when necessary. Pre-fix WebM notes still show errors.
- Send sequencing (strict): `mediaRecorder.stop()` wrapped in a Promise resolved inside `onstop` after chunks combine into the final Blob; abort with "Recorded video is empty" alert if `blob.size === 0`; if storage upload errors, alert with `error.message` and never insert a message row.
- Voice recording via MediaRecorder + `getUserMedia`; audio format depends on browser support (.webm/.ogg/.mp4); video notes max 60s with auto-stop.
- Presence: Supabase Realtime Presence (`channel.track(...)`) on a shared channel drives online status in the members drawer.
- RLS: authenticated users only; users send messages only as themselves; upload/view storage policies.
- Signup trigger creates a `profiles` row; master idempotent SQL script at `supabase/sql/full_setup_script.sql` kept in sync with live DB.

## Open questions & assumptions

- Assumed anon key + RLS policies are sufficient (no custom auth beyond Supabase auth).
- Public bucket chosen per request; assume public read of media URLs is acceptable.
- No file-size limits yet; no limit on media count per message; video notes capped at 60s by design.
- Verify end-to-end with two browser windows: realtime delivery + polling (no flicker), presence green dots, and a fresh video-note recording (confirm MP4 playback on Safari/iOS and camera-flip behavior on a real device).
- Brand/visual identity details still unspecified.