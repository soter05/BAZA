# Project memory

## Product intent & audience

- Real-time chat application built with Vite + React, connected to the user's personal Supabase project (`jaehahpwqkzggyasbjja`).
- Core features: text messaging plus photo/video messaging (image types: jpg, png, gif, webp; video types: mp4, webm, mov).
- Users are authenticated Supabase users; messages support media with or without text captions.

## Brand personality & voice

- Not yet specified; no explicit brand direction given so far.

## Visual design & UX direction

- Chat layout: message bubbles containing media inline; images render cleanly in the bubble with click-to-enlarge (full-screen view); videos use an HTML5 `<video controls playsinline>` player.
- Chat input bar has an attachment control with separate pickers for photos and videos (camera icon → images, video icon → videos).
- Upload flow UX: "Uploading..." loading state during upload; user can add a caption, send media alone, or remove an attachment before sending.
- Acceptable pattern to preserve: inline media in bubbles, media-only messages allowed.

## Decisions, constraints & rationale

- Supabase credentials live in `.env` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`); client initialization reads from there. URL points at the REST endpoint of the user's project.
- Media uploads go to a public Supabase Storage bucket `chat-media` using unique filenames.
- Per-user folder structure in the bucket (`user_id/…`) so no member can overwrite another's files.
- `messages` table stores `media_url` and `media_type` (`'text'`, `'image'`, or `'video'`).
- RLS: authenticated users only; users can send messages only as themselves; upload/view policies on the storage bucket.
- Realtime is enabled on `messages`.
- Signup trigger creates a `profiles` row; `profiles` and `messages` tables were created in an earlier migration.
- A complete, idempotent SQL script (tables, media columns, policies, profile trigger, Realtime, bucket) is saved at `supabase/sql/full_setup_script.sql` as the master copy for recreating the DB elsewhere; it was already applied to the live project.

## Open questions & assumptions

- Assumed anon key + RLS policies are sufficient (no custom auth beyond Supabase auth).
- Public bucket chosen per request; assume public read of media URLs is acceptable.
- No explicit limits yet on file size or media count per message.
- Brand/visual identity details still unspecified.