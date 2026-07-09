import { Injectable } from '@angular/core';
import { ChatRequest, ChatResponse, ChatSettings, SessionDetailsResponse, SessionSummary, StreamChunk } from '../models/chat.models';

const API_BASE = 'http://localhost:8000';

@Injectable({ providedIn: 'root' })
export class ChatService {
  async createSession(settings?: ChatSettings): Promise<{ session_id: string; settings: ChatSettings }> {
    const response = await fetch(`${API_BASE}/api/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings ? { settings } : {}),
    });
    if (!response.ok) {
      throw new Error(await this.extractError(response));
    }
    return response.json();
  }

  async listSessions(): Promise<SessionSummary[]> {
    const response = await fetch(`${API_BASE}/api/sessions`);
    if (!response.ok) {
      throw new Error(await this.extractError(response));
    }
    return response.json();
  }

  async getSession(sessionId: string): Promise<SessionDetailsResponse> {
    const response = await fetch(`${API_BASE}/api/sessions/${sessionId}`);
    if (!response.ok) {
      throw new Error(await this.extractError(response));
    }
    return response.json();
  }

  async deleteSession(sessionId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/api/sessions/${sessionId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error(await this.extractError(response));
    }
  }

  async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!response.ok) {
      throw new Error(await this.extractError(response));
    }
    return response.json();
  }

  streamMessage(
    request: ChatRequest,
    onChunk: (chunk: StreamChunk) => void,
    onError: (error: string) => void,
    onComplete: () => void,
  ): () => void {
    const controller = new AbortController();

    fetch(`${API_BASE}/api/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await this.extractError(response));
        }
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('Streaming not supported');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            try {
              const chunk: StreamChunk = JSON.parse(line.slice(6));
              onChunk(chunk);
              if (chunk.type === 'error') {
                onError(chunk.detail ?? 'Stream error');
                return;
              }
            } catch {
              // skip malformed lines
            }
          }
        }
        onComplete();
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          onError(err.message ?? 'Connection failed');
        }
      });

    return () => controller.abort();
  }

  async checkHealth(): Promise<{ status: string; api_key_configured: boolean }> {
    const response = await fetch(`${API_BASE}/health`);
    if (!response.ok) {
      throw new Error('Backend unavailable');
    }
    return response.json();
  }

  private async extractError(response: Response): Promise<string> {
    try {
      const data = await response.json();
      return data.detail ?? `Request failed (${response.status})`;
    } catch {
      return `Request failed (${response.status})`;
    }
  }
}
