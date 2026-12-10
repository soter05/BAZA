import type { Message, MediaType, User } from '@/types';

export function toUser(id: string, username: string): User {
  return { id, username, joinedAt: 0 };
}

export function toMediaType(value: string): MediaType {
  return value === 'image' || value === 'video' ? value : 'text';
}

export function toMessage(row: {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  media_url: string | null;
  media_type: string;
  created_at: string;
}): Message {
  return {
    id: row.id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    text: row.content,
    mediaUrl: row.media_url,
    mediaType: toMediaType(row.media_type),
    createdAt: new Date(row.created_at).getTime(),
  };
}
