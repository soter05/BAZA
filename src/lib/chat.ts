import { supabase } from '@/lib/supabase';
import { toMessage } from '@/lib/adapters';
import type { Message, MediaType } from '@/types';

export const MESSAGE_COLUMNS =
  'id, sender_id, sender_name, content, media_url, media_type, media_duration, created_at' as const;

interface MessageRow {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  media_url: string | null;
  media_type: string;
  media_duration: number | null;
  created_at: string;
}

export interface MediaUpload {
  url: string;
  type: Exclude<MediaType, 'text'>;
  duration?: number;
}

export async function uploadMedia(
  userId: string,
  file: File | Blob,
  opts: {
    type: 'image' | 'video' | 'voice' | 'video_note';
    extension: string;
    contentType?: string;
  }
): Promise<{ upload?: MediaUpload; error?: string }> {
  if (file.size > 50 * 1024 * 1024) {
    return { error: 'That file is too large. Please pick one under 50 MB.' };
  }

  const uniqueName = `${userId}/${Date.now()}-${crypto.randomUUID()}.${opts.extension}`;

  const { error } = await supabase.storage
    .from('chat-media')
    .upload(uniqueName, file, {
      contentType:
        opts.contentType || file.type || 'application/octet-stream',
      cacheControl: '3600',
    });

  if (error) {
    console.error('Media upload failed:', error.message);
    return { error: 'Upload failed. Please try again.' };
  }

  const { data } = supabase.storage.from('chat-media').getPublicUrl(uniqueName);
  if (!data?.publicUrl) return { error: 'Upload failed. Please try again.' };

  return { upload: { url: data.publicUrl, type: opts.type } };
}

export function extensionForBlob(blob: Blob, fallback: string): string {
  // Strip codec parameters first: "video/webm;codecs=vp8,opus" must map to
  // "webm", not "opus", or browsers refuse to play the stored file
  const base = blob.type.split(';')[0].trim();
  const match = /\/([\w.-]+)$/.exec(base);
  return match ? match[1] : fallback;
}

export async function fetchMessages(): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select(MESSAGE_COLUMNS)
    .order('created_at', { ascending: true })
    .limit(500);

  if (error || !data) return [];
  return (data as MessageRow[]).map(toMessage);
}

export async function sendMessage(
  senderId: string,
  senderName: string,
  text: string,
  media?: MediaUpload
): Promise<Message | null> {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      sender_id: senderId,
      sender_name: senderName,
      content: text,
      media_url: media?.url ?? null,
      media_type: media?.type ?? 'text',
      media_duration: media?.duration ?? null,
    })
    .select(MESSAGE_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    console.error('Message insert failed:', error?.message);
    return null;
  }
  return toMessage(data as MessageRow);
}

export async function fetchMessagesSince(isoTimestamp: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select(MESSAGE_COLUMNS)
    .gt('created_at', isoTimestamp)
    .order('created_at', { ascending: true })
    .limit(100);

  if (error || !data) return [];
  return (data as MessageRow[]).map(toMessage);
}

export function subscribeToMessages(onMessage: (msg: Message) => void) {
  const channel = supabase
    .channel('public:messages')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      (payload) => {
        const row = payload.new as Partial<MessageRow> | null;
        if (!row?.id) return;
        onMessage(toMessage(row as MessageRow));
      }
    )
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.error('Realtime subscription problem:', status);
      }
    });

  return () => {
    supabase.removeChannel(channel);
  };
}
