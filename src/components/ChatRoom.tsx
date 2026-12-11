import { useEffect, useState } from 'react';
import { LogOut, Users, X } from 'lucide-react';
import type { Message, User } from '@/types';
import { getProfile, listMembers, signOut } from '@/lib/auth';
import {
  extensionForBlob,
  fetchMessages,
  fetchMessagesSince,
  sendMessage,
  subscribeToMessages,
  uploadMedia,
  type MediaUpload,
} from '@/lib/chat';
import MessageList from '@/components/MessageList';
import ChatInput from '@/components/ChatInput';
import VideoNoteRecorder from '@/components/VideoNoteRecorder';
import MembersDrawer from '@/components/MembersDrawer';
import { usePresence } from '@/hooks/usePresence';

interface Props {
  initialUser: User;
  onLogout: () => void;
}

export default function ChatRoom({ initialUser, onLogout }: Props) {
  const [user, setUser] = useState<User>(initialUser);
  const [members, setMembers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sendError, setSendError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<MediaUpload | null>(null);
  const [videoNoteOpen, setVideoNoteOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const onlineIds = usePresence(user.id);

  useEffect(() => {
    let active = true;

    getProfile(initialUser.id).then((profile) => {
      if (active && profile) setUser(profile);
    });

    listMembers().then((m) => {
      if (active) setMembers(m);
    });

    fetchMessages().then((msgs) => {
      if (active) setMessages(msgs);
    });

    const unsubscribe = subscribeToMessages((incoming) => {
      if (!active) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
    });

    // Fallback: catch any message realtime missed (connection drops, etc.).
    // Only merges rows that aren't already present, so nothing re-renders otherwise.
    const pollTimer = window.setInterval(async () => {
      if (!active || document.hidden) return;
      setMessages((prev) => {
        if (prev.length === 0) return prev;
        const latest = prev[prev.length - 1];
        fetchMessagesSince(new Date(latest.createdAt).toISOString()).then((fresh) => {
          if (!active || fresh.length === 0) return;
          setMessages((current) => {
            const known = new Set(current.map((m) => m.id));
            const additions = fresh.filter((m) => !known.has(m.id));
            return additions.length > 0 ? [...current, ...additions] : current;
          });
        });
        return prev;
      });
    }, 2000);

    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(pollTimer);
    };
  }, [initialUser.id]);

  const handlePickFile = async (file: File) => {
    setSendError(null);
    setUploading(true);
    const isImage = file.type.startsWith('image/');
    const result = await uploadMedia(user.id, file, {
      type: isImage ? 'image' : 'video',
      extension: file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'bin',
    });
    setUploading(false);
    if (result.error || !result.upload) {
      setSendError(result.error ?? 'Upload failed. Please try again.');
      return;
    }
    setPendingMedia(result.upload);
  };

  const handleSendVoice = async (blob: Blob, duration: number) => {
    setSendError(null);
    setUploading(true);
    const result = await uploadMedia(user.id, blob, {
      type: 'voice',
      extension: extensionForBlob(blob, 'webm'),
    });
    if (result.error || !result.upload) {
      setUploading(false);
      setSendError(result.error ?? 'Upload failed. Please try again.');
      return;
    }
    const msg = await sendMessage(user.id, user.username, '', {
      ...result.upload,
      duration,
    });
    setUploading(false);
    if (!msg) {
      setSendError('Voice message failed to send. Check your connection and try again.');
      return;
    }
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  };

  const handleSendVideoNote = async (blob: Blob, duration: number) => {
    setSendError(null);
    if (blob.size === 0) {
      window.alert('Recorded video is empty');
      return;
    }
    setUploading(true);
    const result = await uploadMedia(user.id, blob, {
      type: 'video_note',
      extension: extensionForBlob(blob, 'webm'),
      contentType: blob.type || 'video/webm',
    });
    if (result.error || !result.upload) {
      setUploading(false);
      window.alert(result.error ?? 'Upload failed. Please try again.');
      return;
    }
    const msg = await sendMessage(user.id, user.username, '', {
      ...result.upload,
      duration,
    });
    setUploading(false);
    if (!msg) {
      setSendError('Video note failed to send. Check your connection and try again.');
      return;
    }
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  };

  const handleSend = async (text: string, media?: MediaUpload) => {
    setSendError(null);
    setPendingMedia(null);
    const msg = await sendMessage(user.id, user.username, text, media);
    if (!msg) {
      setSendError('Message failed to send. Check your connection and try again.');
      return;
    }
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  };  const handleLogout = async () => {
    await signOut();
    onLogout();
  };

  return (
    <div className="h-dvh flex flex-col">
      <header className="flex items-center gap-3 px-4 py-2.5 bg-tg-panel border-b border-white/5 shadow-sm">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-tg-accent to-tg-accentDown flex items-center justify-center shrink-0">
          <Users className="h-5 w-5 text-white" />
        </div>
        <button
          onClick={() => setMembersOpen(true)}
          title="Show members"
          className="flex-1 min-w-0 text-left"
        >
          <h1 className="font-semibold text-[15px] leading-tight truncate">The Bunker</h1>
          <p className="text-xs text-tg-muted truncate">
            {members.length > 0
              ? `${members.length} member${members.length === 1 ? '' : 's'} · ${Math.max(1, onlineIds.length)} online`
              : 'Loading members...'}
          </p>
        </button>
        <button
          onClick={handleLogout}
          title="Log out"
          className="h-10 w-10 flex items-center justify-center rounded-full text-tg-muted hover:text-white hover:bg-white/5 active:scale-90 transition-all"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      {sendError && (
        <div className="flex items-center justify-between gap-2 px-4 py-2 bg-red-950/60 border-t border-red-900/50 text-sm text-red-300">
          <span>{sendError}</span>
          <button
            onClick={() => setSendError(null)}
            className="text-red-400 hover:text-white shrink-0"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {membersOpen && (
        <MembersDrawer
          members={members}
          onlineIds={onlineIds}
          onClose={() => setMembersOpen(false)}
        />
      )}

      <MessageList messages={messages} currentUserId={user.id} />

      <ChatInput
        onSend={handleSend}
        onPickFile={handlePickFile}
        onSendVoice={handleSendVoice}
        onOpenVideoNote={() => setVideoNoteOpen(true)}
        uploading={uploading}
        pendingMedia={pendingMedia}
        onRemoveMedia={() => setPendingMedia(null)}
        onError={setSendError}
      />

      {videoNoteOpen && (
        <VideoNoteRecorder
          onComplete={handleSendVideoNote}
          onError={setSendError}
          onClose={() => setVideoNoteOpen(false)}
        />
      )}
    </div>
  );
}
