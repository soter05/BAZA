import { useCallback, useEffect, useRef, useState } from 'react';

export interface RecordingResult {
  blob: Blob;
  duration: number;
}

type Status = 'idle' | 'starting' | 'recording';

interface Options {
  video: boolean;
  maxSeconds?: number;
  onComplete: (result: RecordingResult) => void;
  onError: (message: string) => void;
}

function pickMimeType(video: boolean): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = video
    ? ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c));
}

export function useMediaRecorder({ video, maxSeconds, onComplete, onError }: Options) {
  const [status, setStatus] = useState<Status>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);
  const cancelledRef = useRef(false);
  const callbacksRef = useRef({ onComplete, onError });
  callbacksRef.current = { onComplete, onError };

  const stopTimer = () => {
    if (timerRef.current !== undefined) {
      window.clearInterval(timerRef.current);
      timerRef.current = undefined;
    }
  };

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
  };

  const start = useCallback(async () => {
    setStatus((prev) => {
      if (prev !== 'idle') return prev;
      void (async () => {
        setStatus('starting');
        try {
          const constraints: MediaStreamConstraints = video
            ? {
                video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
                audio: true,
              }
            : { audio: true };
          const media = await navigator.mediaDevices.getUserMedia(constraints);
          streamRef.current = media;
          setStream(media);

          const mimeType = pickMimeType(video);
          const recorder = new MediaRecorder(media, mimeType ? { mimeType } : undefined);
          chunksRef.current = [];
          cancelledRef.current = false;

          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunksRef.current.push(e.data);
          };
          recorder.onstop = () => {
            const duration = Math.max(
              1,
              Math.round((Date.now() - startedAtRef.current) / 1000)
            );
            const blob = new Blob(chunksRef.current, {
              type: recorder.mimeType || mimeType || (video ? 'video/webm' : 'audio/webm'),
            });
            stopTimer();
            releaseStream();
            recorderRef.current = null;
            const wasCancelled = cancelledRef.current;
            cancelledRef.current = false;
            setStatus('idle');
            if (!wasCancelled) {
              callbacksRef.current.onComplete({ blob, duration });
            }
          };

          startedAtRef.current = Date.now();
          recorder.start();
          recorderRef.current = recorder;
          setElapsed(0);
          stopTimer();
          timerRef.current = window.setInterval(() => {
            const seconds = Math.floor((Date.now() - startedAtRef.current) / 1000);
            setElapsed(seconds);
            if (maxSeconds && seconds >= maxSeconds && recorderRef.current?.state === 'recording') {
              recorderRef.current.stop();
            }
          }, 200);
          setStatus('recording');
        } catch {
          releaseStream();
          setStatus('idle');
          callbacksRef.current.onError(
            video
              ? 'Could not access the camera. Check browser permissions and try again.'
              : 'Could not access the microphone. Check browser permissions and try again.'
          );
        }
      })();
      return prev;
    });
  }, [video, maxSeconds]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    } else {
      stopTimer();
      releaseStream();
      recorderRef.current = null;
      cancelledRef.current = false;
      setStatus('idle');
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      stopTimer();
      try {
        if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      } catch {
        // recorder already gone
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  return { status, elapsed, stream, start, stop, cancel };
}
