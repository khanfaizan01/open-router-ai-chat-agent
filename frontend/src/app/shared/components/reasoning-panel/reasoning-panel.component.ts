import { Component, input } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';

@Component({
  selector: 'app-reasoning-panel',
  standalone: true,
  template: `
    @if (reasoningText()) {
      <div class="mt-2 rounded-lg border border-indigo-500/20 bg-indigo-950/30 overflow-hidden">
        <button
          type="button"
          (click)="expanded = !expanded"
          class="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-indigo-300 hover:bg-indigo-900/30 transition-colors"
        >
          <svg class="h-3.5 w-3.5 transition-transform" [class.rotate-90]="expanded" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
          <span class="flex items-center gap-1.5">
            <span class="inline-block h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse-soft"></span>
            Thinking
          </span>
        </button>
        <div [@expandCollapse]="expanded ? 'open' : 'closed'" class="overflow-hidden">
          <pre class="px-3 pb-3 text-xs leading-relaxed text-indigo-200/80 whitespace-pre-wrap font-mono max-h-48 overflow-y-auto scrollbar-thin">{{ reasoningText() }}</pre>
        </div>
      </div>
    }
  `,
  animations: [
    trigger('expandCollapse', [
      state('closed', style({ height: '0px', opacity: 0 })),
      state('open', style({ height: '*', opacity: 1 })),
      transition('closed <=> open', animate('200ms ease-out')),
    ]),
  ],
})
export class ReasoningPanelComponent {
  reasoningText = input<string | null | undefined>(null);
  expanded = false;
}
