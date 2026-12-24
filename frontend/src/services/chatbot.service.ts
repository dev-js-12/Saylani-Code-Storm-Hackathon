import { api } from './api';

export interface ChatbotReply {
  available: boolean;
  reply?: string;
  source: 'backend' | 'unavailable';
}

export const chatbotService = {
  async ask(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = []
  ): Promise<ChatbotReply> {
    try {
      const response = await api.post('/ai/chat', { message, history }, { timeout: 45000 });
      const reply = response.data?.data?.reply;
      if (typeof reply === 'string' && reply.trim()) {
        return { available: true, reply, source: 'backend' };
      }
      return { available: false, source: 'unavailable' };
    } catch {
      return { available: false, source: 'unavailable' };
    }
  },
};
