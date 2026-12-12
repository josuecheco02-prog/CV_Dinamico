import {
  AfterViewChecked,
  Component,
  ElementRef,
  HostListener,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { ProfileStore } from '../core/services/profile.store';
import { AiAction } from '../core/models/profile.model';
import { TranslatePipe } from '../shared/pipes/translate.pipe';
import { TooltipDirective } from '../shared/directives';

interface Message {
  role: 'user' | 'ai';
  text: string;
  timestamp: Date;
  loading?: boolean;
  action?: AiAction | null;
}

export const CHAT_HISTORY_LIMIT = 50;

export const trimChatHistory = (messages: Message[]): Message[] =>
  messages.length <= CHAT_HISTORY_LIMIT
    ? messages
    : messages.slice(-CHAT_HISTORY_LIMIT);

@Component({
  selector: 'app-ai-chat',
  imports: [TooltipDirective, TranslatePipe],
  templateUrl: './ai-chat.component.html',
  styleUrl: './ai-chat.component.scss',
})
export class AiChatComponent implements AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef<HTMLDivElement>;

  private readonly store = inject(ProfileStore);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly open = signal(false);
  readonly messages = signal<Message[]>([
    {
      role: 'ai',
      text: 'holaSoy2',
      timestamp: new Date(),
    },
  ]);
  readonly inputValue = signal('');
  readonly sending = signal(false);

  private shouldScroll = false;

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollBottom();
      this.shouldScroll = false;
    }
  }

  toggleChat(): void {
    this.open.update((v) => !v);
  }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.open() && !this.elementRef.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  send(): void {
    const query = this.inputValue().trim();
    if (!query || this.sending()) return;

    this.messages.update((msgs) => trimChatHistory([
      ...msgs,
      { role: 'user', text: query, timestamp: new Date() },
      { role: 'ai', text: '', timestamp: new Date(), loading: true },
    ]));
    this.inputValue.set('');
    this.sending.set(true);
    this.shouldScroll = true;

    this.store.askAI(query).subscribe({
      next: (res) => {
        this.messages.update((msgs) => {
          const copy = [...msgs];
          const lastIdx = copy.length - 1;
          copy[lastIdx] = {
            role: 'ai',
            text: res.answer,
            timestamp: new Date(),
            action: res.action ?? null,
          };
          return copy;
        });
        this.sending.set(false);
        this.shouldScroll = true;
      },
      error: () => {
        this.messages.update((msgs) => {
          const copy = [...msgs];
          const lastIdx = copy.length - 1;
          copy[lastIdx] = {
            role: 'ai',
            text: 'No pude conectarme con el backend. Verifica que el servidor esté corriendo en el puerto 3000.',
            timestamp: new Date(),
          };
          return copy;
        });
        this.sending.set(false);
        this.shouldScroll = true;
      },
    });
  }

  goToSection(sectionId: string): void {
    this.open.set(false);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  private scrollBottom(): void {
    if (this.messagesContainer) {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }
}
