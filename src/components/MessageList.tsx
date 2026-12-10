import { useEffect, useRef } from 'react';
import type { Message } from '@/types';

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDay(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return 'Today';
  if (same(d, yesterday)) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

interface Props {
  messages: Message[];
  currentUserId: string;
}

export default function MessageList({ messages, currentUserId }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  let lastDay = '';

  return (
    <div className="flex-1 overflow-y-auto chat-scroll px-3 py-4">
      {messages.length === 0 && (
        <div className="h-full flex flex-col items-center justify-center text-center px-8">
          <div className="h-16 w-16 rounded-full bg-tg-panel flex items-center justify-center mb-4">
            <span className="text-2xl">👋</span>
          </div>
          <p className="text-sm text-tg-muted">
            No messages yet. Say hi to the group.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-0.5">
        {messages.map((m, i) => {
          const mine = m.senderId === currentUserId;
          const prev = messages[i - 1];
          const isFirstOfGroup = !prev || prev.senderId !== m.senderId;
          const day = formatDay(m.createdAt);
          const showDay = day !== lastDay;
          lastDay = day;

          return (
            <div key={m.id}>
              {showDay && (
                <div className="flex justify-center my-3">
                  <span className="text-[11px] text-white/60 bg-black/30 rounded-full px-3 py-1">
                    {day}
                  </span>
                </div>
              )}
              <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${isFirstOfGroup ? 'mt-2' : ''}`}>
                <div
                  className={`max-w-[85%] sm:max-w-[70%] px-3 py-2 text-[15px] leading-snug animate-bubble ${
                    mine
                      ? 'bg-tg-bubbleOut text-white rounded-2xl rounded-br-md'
                      : 'bg-tg-bubbleIn text-tg-text rounded-2xl rounded-bl-md'
                  }`}
                >
                  {!mine && isFirstOfGroup && (
                    <div className="text-xs font-semibold text-tg-accent mb-0.5">
                      {m.senderName}
                    </div>
                  )}
                  <div className="whitespace-pre-wrap break-words">{m.text}</div>
                  <div className="flex justify-end items-center gap-1 mt-0.5">
                    <span className="text-[10px] text-white/50">{formatTime(m.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div ref={bottomRef} />
    </div>
  );
}
