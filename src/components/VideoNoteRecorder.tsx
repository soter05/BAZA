import { useEffect, useRef, useState } from 'react';
import { Camera, Send, Trash2 } from 'lucide-react';
import { useMediaRecorder } from '@/hooks/useMediaRecorder';

const MAX_SECONDS = 60;

interface Props {
  onComplete: (blob: Blob, duration: number) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

export default function VideoNoteRecorder({ onComplete, onError, onClose }: Props) {
  const recorder = useMediaRecorder({
    video: true,
    maxSeconds: MAX_SECONDS,
    onComplete: (result) => onComplete(result.blob, result.duration),
    onError,
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (videoRef.current && recorder.stream) {
      videoRef.current.srcObject = recorder.stream;
    }
  }, [recorder.stream]);

  const close = () => {
    setClosing(true);
    recorder.cancel();
    onClose();
  };

  const send = () => {
    recorder.stop();
    onClose();
  };

  const progress = Math.min(1, recorder.elapsed / MAX_SECONDS);
  const ringColor = progress > 0.85 ? '#ef4444' : '#4cc2c9';
  const circumference = 2 * Math.PI * 30;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 animate-fade">
      <div className="relative">
        <svg className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] -rotate-90 pointer-events-none" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
          {recorder.status === 'recording' && (
            <circle
              cx="32"
              cy="32"
              r="30"
              fill="none"
              stroke={ringColor}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
            />
          )}
        </svg>
        <div className="h-64 w-64 rounded-full overflow-hidden bg-black border border-white/10">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="h-full w-full object-cover -scale-x-100"
          />
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10">
        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-sm text-white tabular-nums">
          {recorder.elapsed}s / {MAX_SECONDS}s
        </span>
      </div>

      <div className="mt-6 flex items-center gap-6">
        <button
          type="button"
          onClick={close}
          disabled={closing}
          title="Cancel"
          className="h-12 w-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-90 transition-all text-white"
        >
          <Trash2 className="h-5 w-5" />
        </button>
        <div className="h-14 w-14 rounded-full bg-white/10 flex items-center justify-center">
          <Camera className="h-6 w-6 text-white/70" />
        </div>
        <button
          type="button"
          onClick={send}
          disabled={closing || recorder.status !== 'recording' || recorder.elapsed < 1}
          title="Send video note"
          className="h-12 w-12 flex items-center justify-center rounded-full bg-tg-accentDown hover:bg-tg-accent active:scale-90 transition-all text-white disabled:opacity-40"
        >
          <Send className="h-5 w-5" />
        </button>
      </div>

      <p className="mt-6 text-xs text-white/50 text-center px-8">
        Recording a circular video note, up to {MAX_SECONDS} seconds.
      </p>
    </div>
  );
}
