import { supabase } from '@/lib/supabase';
import { toMessage } from '@/lib/adapters';
import type { Message, MediaType } from '@/types';

export const MESSAGE_COLUMNS = 'id, sender_id, sender_name, content, media_url, media_type, created_at' as const;

interface MessageRow {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  media_url: string | null;
  media_type: string;
  created_at: string;
}

export interface MediaUpload {
  url: string;
  type: Exclude<MediaType, 'text'>;
}

export async function uploadMedia(
  userId: string,
  file: File
): Promise<{ upload?: MediaUpload; error?: string }> {
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  if (!isImage && !isVideo) return { error: 'Only image or video files can be sent.' };
  if (file.size > 50 * 1024 * 1024) {
    return { error: 'That file is too large. Please pick one under 50 MB.' };
  }

  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'bin';
  const uniqueName = `${userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from('chat-media')
    .upload(uniqueName, file, { contentType: file.type, cacheControl: '3600' });

  if (error) {
    console.error('Media upload failed:', error.message);
    return { error: 'Upload failed. Please try again.' };
  }

  const { data } = supabase.storage.from('chat-media').getPublicUrl(uniqueName);
  if (!data?.publicUrl) return { error: 'Upload failed. Please try again.' };

  return { upload: { url: data.publicUrl, type: isImage ? 'image' : 'video' } };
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
    })
    .select(MESSAGE_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    console.error('Message insert failed:', error?.message);
    return null;
  }
  return toMessage(data as MessageRow);
}

export function subscribeToMessages(onMessage: (msg: Message) => void) {
  const channel = supabase
    .channel('bunker-messages')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      (payload) => {
        onMessage(toMessage(payload.new as unknown as MessageRow));
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
