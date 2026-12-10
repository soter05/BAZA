import { supabase } from '@/lib/supabase';
import { toMessage } from '@/lib/adapters';
import type { Message } from '@/types';

export async function fetchMessages(): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_id, sender_name, content, created_at')
    .order('created_at', { ascending: true })
    .limit(500);

  if (error || !data) return [];
  return data.map(toMessage);
}

export async function sendMessage(
  senderId: string,
  senderName: string,
  text: string
): Promise<Message | null> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ sender_id: senderId, sender_name: senderName, content: text })
    .select('id, sender_id, sender_name, content, created_at')
    .maybeSingle();

  if (error) {
    console.error('Message insert failed:', error.message);
    return null;
  }
  return toMessage(data);
}

export function subscribeToMessages(onMessage: (msg: Message) => void) {
  const channel = supabase
    .channel('bunker-messages')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      (payload) => {
        onMessage(toMessage(payload.new as Record<string, string>));
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
