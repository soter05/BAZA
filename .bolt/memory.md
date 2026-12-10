# Project memory

## Product intent & audience

- Real-time chat application built with Vite + React, connected to the user's personal Supabase project (`jaehahpwqkzggyasbjja`).
- Core features: text messaging; photo/video messaging (jpg, png, gif, webp; mp4, webm, mov); voice messages; Telegram-style circular video notes.
- Users are authenticated Supabase users; messages support media with or without text captions.

## Brand personality & voice

- Not yet specified; no explicit brand direction given.

## Visual design & UX direction

- Chat layout: message bubbles with media inline; images click-to-enlarge (full-screen); videos use HTML5 `<video controls playsinline>`; media-only messages allowed.
- Chat input bar: attachment control with photo/video pickers, plus mic button and a video-note control that opens a recorder overlay instead of a file picker.
- Upload flow: "Uploading..." state; optional caption; removable attachment before send.
- Voice recording UX: input bar transforms into a recording indicator — red pulsing dot, live timer (m:ss), trash/cancel and checkmark/send buttons.
- Voice message rendering: compact player in bubble — round play/pause button, progress bar, duration shown as current over total.
- Video note recording UX: compact overlay with large circular mirrored (selfie) camera preview, circular progress ring filling over 60s (turns red near limit, auto-stop at 60s), live timer with red dot, cancel and send buttons (send enabled once recording exists).
- Video note rendering: perfect circle bubble (rounded-full, aspect-square, object-cover), no player bars; tap to play/pause, duration badge when paused, mute/unmute control while playing.
- Graceful permission-denied messaging for mic/camera.
- Patterns to preserve: inline media in bubbles, circular styling for video notes, clean minimal recorder indicators.

## Decisions, constraints & rationale

- Supabase credentials in `.env` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`); client initialized from there.
- All media uploads (images, videos, audio, video notes) go to public Supabase Storage bucket `chat-media` with unique filenames under per-user folders (`user_id/…`) to prevent overwrites.
- `messages.media_type` values now: `'text'`, `'image'`, `'video'`, `'voice'`, `'video_note'`; check constraint updated via migration applied to live DB.
- Added `duration` column on `messages` so players can show clip length immediately.
- Recording via browser MediaRecorder API + `getUserMedia`; audio formats depend on browser support (.webm/.ogg/.mp4); video notes recorded at 480×480, front camera (`facingMode: 'user'`, mirrored preview), max 60 seconds.
- RLS: authenticated users only; users send messages only as themselves; upload/view policies on storage bucket.
- Realtime enabled on `messages`.
- Signup trigger creates a `profiles` row; `profiles` and `messages` created in earlier migration.
- Master idempotent SQL script at `supabase/sql/full_setup_script.sql` kept in sync with live DB (tables, media columns incl. `duration` + new media types, policies, profile trigger, Realtime, bucket).

## Open questions & assumptions

- Assumed anon key + RLS policies are sufficient (no custom auth beyond Supabase auth).
- Public bucket chosen per request; assume public read of media URLs is acceptable.
- No file-size limits yet; video notes capped at 60s by design; no limit on media count per message.
- Camera/mic recording flows were not manually exercised; only verified via build — real-device behavior unconfirmed.
- Brand/visual identity details still unspecified.