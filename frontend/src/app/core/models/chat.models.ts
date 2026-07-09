export interface ChatSettings {
  reasoning_effort: 'no_think' | 'low' | 'high';
  temperature: number;
  max_tokens: number | null;
  top_p: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | null;
  reasoning_details?: unknown[] | null;
  reasoning_text?: string | null;
  isStreaming?: boolean;
}

export interface ChatRequest {
  message: string;
  session_id?: string | null;
  settings?: ChatSettings;
}

export interface ChatResponse {
  session_id: string;
  message: ChatMessage;
  reasoning_text?: string | null;
}

export interface SessionSummary {
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  settings: ChatSettings;
}

export interface SessionDetailsResponse {
  session_id: string;
  messages: ChatMessage[];
  settings: ChatSettings;
}

export interface StreamChunk {
  type: 'session' | 'chunk' | 'done' | 'error';
  session_id?: string;
  content?: string | null;
  reasoning?: string | null;
  reasoning_details?: unknown[] | null;
  reasoning_text?: string | null;
  detail?: string;
}

export const DEFAULT_SETTINGS: ChatSettings = {
  reasoning_effort: 'low',
  temperature: 0.9,
  max_tokens: null,
  top_p: 1.0,
};
