export interface User {
  id: string;
  username: string;
  joinedAt: number;
}

export type MediaType = 'text' | 'image' | 'video';

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  mediaUrl: string | null;
  mediaType: MediaType;
  createdAt: number;
}
