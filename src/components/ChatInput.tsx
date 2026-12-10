import { useState } from 'react';
import { ImagePlus, Mic, Send, Video } from 'lucide-react';

interface Props {
  onSend: (text: string) => void;
}

export default function ChatInput({ onSend }: Props) {
  const [value, setValue] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = value.trim();
    if (!text) return;
    onSend(text);
    setValue('');
  };

  const placeholderBtn =
    'h-10 w-10 flex items-center justify-center rounded-full text-tg-muted hover:text-tg-accent hover:bg-white/5 active:scale-90 transition-all';

  return (
    <form
      onSubmit={submit}
      className="flex items-end gap-1 px-2 py-2 bg-tg-panel border-t border-white/5"
    >
      <button
        type="button"
        title="Send photo or video (coming soon)"
        className={placeholderBtn}
        onClick={() => {}}
      >
        <ImagePlus className="h-5 w-5" />
      </button>
      <button
        type="button"
        title="Record voice message (coming soon)"
        className={placeholderBtn}
        onClick={() => {}}
      >
        <Mic className="h-5 w-5" />
      </button>
      <button
        type="button"
        title="Record video note (coming soon)"
        className={placeholderBtn}
        onClick={() => {}}
      >
        <Video className="h-5 w-5" />
      </button>

      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Message"
        className="flex-1 bg-tg-raised border border-white/5 rounded-full px-4 py-2.5 text-sm placeholder:text-tg-muted/70 focus:outline-none focus:border-tg-accent/60 transition-colors"
      />

      <button
        type="submit"
        title="Send"
        disabled={!value.trim()}
        className={`h-10 w-10 flex items-center justify-center rounded-full transition-all active:scale-90 ${
          value.trim()
            ? 'bg-tg-accentDown text-white hover:bg-tg-accent'
            : 'text-tg-muted'
        }`}
      >
        <Send className="h-5 w-5" />
      </button>
    </form>
  );
}
