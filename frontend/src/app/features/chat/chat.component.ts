import { Component, ElementRef, OnInit, ViewChild, afterNextRender } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, NgClass, NgIf } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { ChatService } from '../../core/services/chat.service';
import { ChatMessage, ChatSettings, DEFAULT_SETTINGS, SessionSummary } from '../../core/models/chat.models';
import { ReasoningPanelComponent } from '../../shared/components/reasoning-panel/reasoning-panel.component';
import { TypingIndicatorComponent } from '../../shared/components/typing-indicator/typing-indicator.component';
import { SettingsDrawerComponent } from '../../shared/components/settings-drawer/settings-drawer.component';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    FormsModule,
    NgClass,
    NgIf,
    DatePipe,
    ReasoningPanelComponent,
    TypingIndicatorComponent,
    SettingsDrawerComponent,
  ],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.css',
  animations: [
    trigger('messageIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(12px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
  ],
})
export class ChatComponent implements OnInit {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;

  messages: ChatMessage[] = [];
  recentSessions: SessionSummary[] = [];
  inputText = '';
  sessionId: string | null = null;
  settings: ChatSettings = { ...DEFAULT_SETTINGS };
  isLoading = false;
  isWaitingForFirstToken = false;
  settingsOpen = false;
  isAutoScrollEnabled = true;
  errorMessage: string | null = null;
  backendReady = false;
  apiKeyConfigured = false;

  private abortStream: (() => void) | null = null;

  constructor(private chatService: ChatService) {
    afterNextRender(() => this.scrollToBottom());
  }

  async ngOnInit(): Promise<void> {
    try {
      const health = await this.chatService.checkHealth();
      this.backendReady = health.status === 'ok';
      this.apiKeyConfigured = health.api_key_configured;
    } catch {
      this.backendReady = false;
      this.errorMessage = 'Backend is not running. Start it with: uvicorn main:app --reload --port 8000';
    }

    await this.loadRecentSessions();
    await this.startNewChat();
  }

  async startNewChat(): Promise<void> {
    this.abortStream?.();
    this.messages = [];
    this.errorMessage = null;
    this.isLoading = false;
    this.isWaitingForFirstToken = false;

    try {
      const session = await this.chatService.createSession(this.settings);
      this.sessionId = session.session_id;
      this.settings = session.settings;
      await this.loadRecentSessions();
    } catch (err: unknown) {
      this.errorMessage = err instanceof Error ? err.message : 'Failed to create session';
    }
  }

  async openSession(sessionId: string): Promise<void> {
    if (this.isLoading) {
      this.abortStream?.();
    }

    this.errorMessage = null;
    this.isLoading = true;

    try {
      const session = await this.chatService.getSession(sessionId);
      this.sessionId = session.session_id;
      this.settings = { ...session.settings };
      this.messages = (session.messages ?? []).map((message) => ({
        ...message,
        content: message.content ?? '',
        reasoning_text: this.extractReasoningText(message.reasoning_details),
        isStreaming: false,
      }));
      await this.loadRecentSessions();
      this.scrollToBottom();
    } catch (err: unknown) {
      this.errorMessage = err instanceof Error ? err.message : 'Failed to load session';
    } finally {
      this.isLoading = false;
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    if (!sessionId) return;
    try {
      await this.chatService.deleteSession(sessionId);
      if (this.sessionId === sessionId) {
        await this.startNewChat();
      }
      await this.loadRecentSessions();
    } catch (err: unknown) {
      this.errorMessage = err instanceof Error ? err.message : 'Failed to delete session';
    }
  }

  toggleAutoScroll(): void {
    this.isAutoScrollEnabled = !this.isAutoScrollEnabled;
  }

  onSettingsChange(newSettings: ChatSettings): void {
    this.settings = { ...newSettings };
  }

  async sendMessage(): Promise<void> {
    const text = this.inputText.trim();
    if (!text || this.isLoading || !this.sessionId) return;

    this.inputText = '';
    this.errorMessage = null;
    this.isLoading = true;
    this.isWaitingForFirstToken = true;

    this.messages.push({ role: 'user', content: text });
    const assistantMsg: ChatMessage = {
      role: 'assistant',
      content: '',
      reasoning_text: '',
      isStreaming: true,
    };
    this.messages.push(assistantMsg);
    if (this.isAutoScrollEnabled) {
      this.scrollToBottom();
    }

    this.abortStream = this.chatService.streamMessage(
      {
        message: text,
        session_id: this.sessionId,
        settings: this.settings,
      },
      (chunk) => {
        if (chunk.type === 'session' && chunk.session_id) {
          this.sessionId = chunk.session_id;
        }

        if (chunk.type === 'chunk') {
          this.isWaitingForFirstToken = false;
          const last = this.messages[this.messages.length - 1];
          if (chunk.content) {
            last.content = (last.content ?? '') + chunk.content;
          }
          if (chunk.reasoning) {
            last.reasoning_text = (last.reasoning_text ?? '') + chunk.reasoning;
          }
          if (chunk.reasoning_text) {
            last.reasoning_text = chunk.reasoning_text;
          }
          if (this.isAutoScrollEnabled) {
            this.scrollToBottom();
          }
        }

        if (chunk.type === 'done') {
          const last = this.messages[this.messages.length - 1];
          if (chunk.content) last.content = chunk.content;
          if (chunk.reasoning_text) last.reasoning_text = chunk.reasoning_text;
          if (chunk.reasoning_details) last.reasoning_details = chunk.reasoning_details;
          last.isStreaming = false;
          this.isLoading = false;
          this.isWaitingForFirstToken = false;
          if (this.isAutoScrollEnabled) {
            this.scrollToBottom();
          }
          void this.loadRecentSessions();
        }

        if (chunk.type === 'error') {
          this.handleError(chunk.detail ?? 'Stream error');
        }
      },
      (error) => this.handleError(error),
      () => {
        const last = this.messages[this.messages.length - 1];
        if (last?.isStreaming) {
          last.isStreaming = false;
        }
        this.isLoading = false;
        this.isWaitingForFirstToken = false;
        void this.loadRecentSessions();
      },
    );
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  dismissError(): void {
    this.errorMessage = null;
  }

  private async loadRecentSessions(): Promise<void> {
    try {
      this.recentSessions = await this.chatService.listSessions();
    } catch {
      this.recentSessions = [];
    }
  }

  private extractReasoningText(reasoningDetails: unknown): string | null {
    if (!Array.isArray(reasoningDetails)) {
      return null;
    }

    const parts: string[] = [];
    for (const item of reasoningDetails) {
      if (typeof item === 'string') {
        parts.push(item);
      } else if (item && typeof item === 'object') {
        const detail = item as { type?: string; text?: string; summary?: string };
        if (detail.text) {
          parts.push(detail.text);
        } else if (detail.summary) {
          parts.push(detail.summary);
        }
      }
    }
    return parts.length ? parts.join('\n') : null;
  }

  private handleError(message: string): void {
    this.errorMessage = message;
    this.isLoading = false;
    this.isWaitingForFirstToken = false;
    const last = this.messages[this.messages.length - 1];
    if (last?.role === 'assistant' && last.isStreaming && !last.content) {
      this.messages.pop();
    } else if (last?.isStreaming) {
      last.isStreaming = false;
    }
    void this.loadRecentSessions();
  }

  renderMarkdown(content: string | null | undefined): string {
    if (!content) return '';
    return content
      .replace(/\n/g, '<br />')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code class="rounded bg-slate-900/70 px-1 py-0.5 text-xs">$1</code>');
  }

  private scrollToBottom(): void {
    requestAnimationFrame(() => {
      const el = this.messagesContainer?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }
}
