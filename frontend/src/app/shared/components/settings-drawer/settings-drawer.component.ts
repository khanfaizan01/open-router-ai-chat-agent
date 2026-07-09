import { Component, effect, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatSettings, DEFAULT_SETTINGS } from '../../../core/models/chat.models';

@Component({
  selector: 'app-settings-drawer',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-fade-in" (click)="close.emit()"></div>
      <aside class="fixed right-0 top-0 z-50 h-full w-80 bg-slate-900 border-l border-slate-700/50 shadow-2xl animate-slide-up overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-700/50 px-5 py-4">
          <h2 class="text-sm font-semibold text-slate-100">Settings</h2>
          <button type="button" (click)="close.emit()" class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors active:scale-95">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="space-y-6 p-5">
          <div>
            <label class="mb-2 block text-xs font-medium text-slate-400">Reasoning effort</label>
            <select
              [(ngModel)]="localSettings.reasoning_effort"
              (ngModelChange)="emitChange()"
              class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="no_think">Fast (no thinking)</option>
              <option value="low">Low reasoning</option>
              <option value="high">Deep reasoning</option>
            </select>
          </div>

          <div>
            <label class="mb-2 flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Temperature</span>
              <span class="text-indigo-400">{{ localSettings.temperature }}</span>
            </label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              [(ngModel)]="localSettings.temperature"
              (ngModelChange)="emitChange()"
              class="w-full accent-indigo-500"
            />
          </div>

          <div>
            <label class="mb-2 flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Top P</span>
              <span class="text-indigo-400">{{ localSettings.top_p }}</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              [(ngModel)]="localSettings.top_p"
              (ngModelChange)="emitChange()"
              class="w-full accent-indigo-500"
            />
          </div>

          <div>
            <label class="mb-2 block text-xs font-medium text-slate-400">Max tokens (optional)</label>
            <input
              type="number"
              [(ngModel)]="localSettings.max_tokens"
              (ngModelChange)="emitChange()"
              placeholder="Auto"
              min="1"
              max="32000"
              class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </aside>
    }
  `,
})
export class SettingsDrawerComponent {
  open = input(false);
  settings = input<ChatSettings>(DEFAULT_SETTINGS);
  close = output<void>();
  settingsChange = output<ChatSettings>();

  localSettings: ChatSettings = { ...DEFAULT_SETTINGS };

  constructor() {
    effect(() => {
      this.localSettings = { ...this.settings() };
    });
  }

  emitChange(): void {
    this.settingsChange.emit({ ...this.localSettings });
  }
}
