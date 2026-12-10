export interface User {
  id: string;
  username: string;
  joinedAt: number;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: number;
}
