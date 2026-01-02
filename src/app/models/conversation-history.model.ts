export interface ConversationHistory {
  sessionId: string;
  messageCount: number;
  messages: Array<{
    role: string;
    content: string;
    timestamp: string;
    tokensUsed?: number;
  }>;
}
