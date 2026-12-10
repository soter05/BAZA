import type { Message, MediaType, User } from '@/types';

export function toUser(id: string, username: string): User {
  return { id, username, joinedAt: 0 };
}

export function toMediaType(value: string): MediaType {
  return value === 'image' || value === 'video' || value === 'voice' || value === 'video_note'
    ? value
    : 'text';
}

export function toMessage(row: {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  media_url: string | null;
  media_type: string;
  media_duration: number | null;
  created_at: string;
}): Message {
  return {
    id: row.id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    text: row.content,
    mediaUrl: row.media_url,
    mediaType: toMediaType(row.media_type),
    mediaDuration: row.media_duration,
    createdAt: new Date(row.created_at).getTime(),
  };
}
