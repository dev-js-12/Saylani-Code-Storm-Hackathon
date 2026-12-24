'use client';

import { FormEvent, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MessageCircle, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CHAT_TOPICS } from '@/lib/help-content';
import { chatbotService } from '@/services/chatbot.service';
import { useAuthStore } from '@/store/auth';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
}

export function ChatbotWidget() {
  const reduce = useReducedMotion();
  const user = useAuthStore((state) => state.user);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'system',
      text: 'Ask about reporting, the public map, rain alerts, NGOs, or complaint tracking.',
    },
  ]);

  const roleHint = useMemo(() => {
    if (!user) return 'You are browsing publicly. Map and weather help do not require an account.';
    if (user.role === 'CITIZEN') return 'You are signed in as a citizen. I can help with reporting and tracking.';
    if (user.role === 'ADMIN') return 'You are signed in as an administrator. Public reporting guidance still applies to citizens.';
    if (user.role === 'NGO') return 'You are signed in as an NGO. I can explain shared reports, activities, and donation safety.';
    return 'You are signed in as a field worker. I can explain assignments and public map colors.';
  }, [user]);

  const addTopic = (answer: string) => {
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: 'assistant', text: answer },
    ]);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    const history = messages
      .filter((item) => item.role === 'user' || item.role === 'assistant')
      .slice(-8)
      .map((item) => ({ role: item.role as 'user' | 'assistant', content: item.text }));
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'user', text }]);
    setPending(true);
    const result = await chatbotService.ask(text, history);
    setPending(false);
    if (result.available && result.reply) {
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', text: result.reply! }]);
      return;
    }
    setMessages((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        role: 'system',
        text: result.available
          ? 'The assistant could not answer that question just now. Choose a help topic or try again.'
          : 'The assistant could not reach the live AI service. Choose a help topic for accurate WaterWatch guidance.',
      },
    ]);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-navy text-white shadow-xl transition hover:scale-105"
        aria-label={open ? 'Close help chat' : 'Open help chat'}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.section
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
            className="fixed bottom-24 right-4 z-50 flex h-[min(70vh,560px)] w-[min(calc(100vw-2rem),380px)] flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-2xl"
            aria-label="WaterWatch help chat"
          >
            <header className="bg-navy px-4 py-3 text-white">
              <p className="font-semibold">WaterWatch assistant</p>
              <p className="text-xs text-slate-200">{roleHint}</p>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
                    message.role === 'user'
                      ? 'ml-auto bg-navy text-white'
                      : message.role === 'system'
                        ? 'bg-amber-50 text-amber-950'
                        : 'bg-slate-100 text-navy'
                  }`}
                >
                  {message.text}
                </div>
              ))}
              {pending ? <p className="text-xs text-muted">Looking up WaterWatch guidance…</p> : null}
              <div className="flex flex-wrap gap-2">
                {CHAT_TOPICS.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs text-navy hover:bg-slate-200"
                    onClick={() => addTopic(topic.answer)}
                  >
                    {topic.label}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={onSubmit} className="flex gap-2 border-t border-border p-3">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                className="h-10 flex-1 rounded-xl border border-border px-3 text-sm outline-none focus:border-cyan"
                placeholder="Ask about reporting or the map"
                aria-label="Chat message"
              />
              <Button type="submit" size="icon" disabled={pending} aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </>
  );
}
