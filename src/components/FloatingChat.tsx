import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { Friend } from '../types/app';
import { UserAvatar } from './ItemArtwork';

interface FloatingChatProps {
  friends: Friend[];
}

export function FloatingChat({ friends }: FloatingChatProps) {
  const [open, setOpen] = useState(false);
  const [activeFriend, setActiveFriend] = useState<Friend | null>(null);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Record<string, { fromMe: boolean; text: string }[]>>({
    f1: [{ fromMe: false, text: 'Hey! Thanks for the Robux earlier!' }],
    f2: [{ fromMe: false, text: 'Are you playing Steal a Brainrot today?' }],
  });

  const sendMsg = () => {
    if (!activeFriend || !draft.trim()) return;
    const text = draft.trim();
    setMessages((prev) => ({
      ...prev,
      [activeFriend.id]: [...(prev[activeFriend.id] ?? []), { fromMe: true, text }],
    }));
    setDraft('');
  };

  return (
    <div className="fixed bottom-0 right-4 z-30">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-[156px] h-[36px] px-3.5 rounded-t-xl bg-white dark:bg-[#1E2025] border border-b-0 border-[#D8DCE2] dark:border-[#31353E] shadow-lg flex items-center justify-between text-[13px] font-bold text-[#111216] dark:text-white hover:bg-[#F7F8FA] dark:hover:bg-[#252830] transition-colors"
        >
          <span>Chat</span>
          <MessageSquare className="w-3.5 h-3.5 text-[#60646C]" />
        </button>
      ) : (
        <div className="w-[300px] h-[360px] rounded-t-xl bg-white dark:bg-[#1E2025] border border-b-0 border-[#D8DCE2] dark:border-[#31353E] shadow-2xl flex flex-col overflow-hidden animate-modal-pop">
          <div className="h-[40px] px-3.5 border-b border-[#EBEDF0] dark:border-[#2C3038] flex items-center justify-between bg-[#F7F8FA] dark:bg-[#23262E]">
            <button
              type="button"
              onClick={() => setActiveFriend(null)}
              className="text-[13px] font-bold truncate hover:underline"
            >
              {activeFriend ? `← ${activeFriend.displayName}` : 'Chat'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Minimize chat"
              className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!activeFriend ? (
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {friends.slice(0, 8).map((friend) => (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => setActiveFriend(friend)}
                  className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F2F4F7] dark:hover:bg-[#282C35] text-left"
                >
                  <UserAvatar seed={friend.avatarSeed} avatarUrl={friend.avatarUrl} size={32} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold truncate">{friend.displayName}</div>
                    <div className="text-[11px] text-[#6B7280] truncate">Tap to chat</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {(messages[activeFriend.id] ?? []).map((m, idx) => (
                  <div
                    key={idx}
                    className={`max-w-[82%] px-3 py-1.5 rounded-xl text-[12.5px] ${
                      m.fromMe
                        ? 'ml-auto bg-[#335FFF] text-white'
                        : 'bg-[#F2F4F7] dark:bg-[#2A2E37] text-[#111216] dark:text-white'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
                {(messages[activeFriend.id] ?? []).length === 0 && (
                  <p className="text-center text-[12px] text-[#9CA3AF] mt-8">
                    Start a conversation with {activeFriend.displayName}
                  </p>
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMsg();
                }}
                className="p-2 border-t border-[#EBEDF0] dark:border-[#2C3038] flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Say something..."
                  className="flex-1 h-[32px] px-2.5 rounded-lg bg-[#F4F5F7] dark:bg-[#262932] text-[12.5px] outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="w-8 h-8 rounded-lg bg-[#335FFF] text-white flex items-center justify-center"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
