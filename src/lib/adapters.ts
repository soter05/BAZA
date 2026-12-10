import type { Message, User } from '@/types';

export function toUser(id: string, username: string): User {
  return { id, username, joinedAt: 0 };
}

export function toMessage(row: {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  created_at: string;
}): Message {
  return {
    id: row.id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    text: row.content,
    createdAt: new Date(row.created_at).getTime(),
  };
}
