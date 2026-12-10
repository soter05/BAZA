import { useRef, useState } from 'react';
import { ImagePlus, Mic, Send, Video, X } from 'lucide-react';
import type { MediaUpload } from '@/lib/chat';

const ACCEPTED_TYPES =
  'image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime';

interface Props {
  onSend: (text: string, media?: MediaUpload) => void;
  onPickFile: (file: File) => void;
  uploading: boolean;
  pendingMedia: MediaUpload | null;
  onRemoveMedia: () => void;
}

export default function ChatInput({
  onSend,
  onPickFile,
  uploading,
  pendingMedia,
  onRemoveMedia,
}: Props) {
  const [value, setValue] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    const text = value.trim();
    if (!text && !pendingMedia) return;
    onSend(text, pendingMedia ?? undefined);
    setValue('');
  };

  const placeholderBtn =
    'h-10 w-10 flex items-center justify-center rounded-full text-tg-muted hover:text-tg-accent hover:bg-white/5 active:scale-90 transition-all disabled:opacity-50';

  return (
    <form
      onSubmit={submit}
      className="flex items-end gap-1 px-2 py-2 bg-tg-panel border-t border-white/5"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPickFile(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        title="Send photo"
        disabled={uploading}
        className={placeholderBtn}
        onClick={() => fileInputRef.current?.click()}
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
      <input
        ref={videoInputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPickFile(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        title="Send video"
        disabled={uploading}
        className={placeholderBtn}
        onClick={() => videoInputRef.current?.click()}
      >
        <Video className="h-5 w-5" />
      </button>

      <div className="flex-1 flex flex-col gap-1.5">
        {uploading && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-tg-raised rounded-xl text-xs text-tg-muted">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-tg-muted border-t-tg-accent animate-spin" />
            Uploading...
          </div>
        )}
        {!uploading && pendingMedia && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-tg-raised rounded-xl text-xs text-tg-muted">
            <span className="text-tg-accent">
              {pendingMedia.type === 'image' ? 'Photo' : 'Video'} attached
            </span>
            <button
              type="button"
              onClick={onRemoveMedia}
              title="Remove attachment"
              className="hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Message"
          className="w-full bg-tg-raised border border-white/5 rounded-full px-4 py-2.5 text-sm placeholder:text-tg-muted/70 focus:outline-none focus:border-tg-accent/60 transition-colors"
        />
      </div>

      <button
        type="submit"
        title="Send"
        disabled={uploading || (!value.trim() && !pendingMedia)}
        className={`h-10 w-10 flex items-center justify-center rounded-full transition-all active:scale-90 ${
          value.trim() || pendingMedia
            ? 'bg-tg-accentDown text-white hover:bg-tg-accent'
            : 'text-tg-muted'
        }`}
      >
        <Send className="h-5 w-5" />
      </button>
    </form>
  );
}
