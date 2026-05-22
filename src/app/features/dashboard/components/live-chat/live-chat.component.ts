import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, AfterViewChecked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, merge, of } from 'rxjs';
import { filter, map, scan, startWith } from 'rxjs/operators';
import { ChatMessage, TokenPacket, WebsocketService } from '../../../../core/services/websocket.service';

interface NarratorAccumulator {
  author: string;
  text: string;
  done: boolean;
}

@Component({
  selector: 'app-live-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="glass-card rounded-3xl p-5 h-full flex flex-col justify-between relative overflow-hidden">
      <!-- Ambient light -->
      <div class="absolute -left-10 -top-10 w-36 h-36 bg-primary/5 rounded-full blur-2xl pointer-events-none"></div>

      <!-- Chat Header -->
      <div class="pb-3 border-b border-border/60 mb-4 flex items-center justify-between">
        <h3 class="text-sm font-bold text-white tracking-wide uppercase font-sans">
          Live Event Chat
        </h3>
        <span class="text-[10px] text-zinc-500 font-semibold font-mono">
          SECURE PROTOCOL
        </span>
      </div>

      <!-- Chat Messages Logs Area -->
      <div #scrollContainer class="flex-1 overflow-y-auto pr-1 space-y-3.5 max-h-[360px] min-h-[300px] mb-4">
        
        <!-- Pinned Active Narrator Typewriter Token Stream -->
        <div *ngIf="narratorText$ | async as narrator">
          <div *ngIf="!narrator.done" class="border border-primary/25 bg-primary/5 p-3.5 rounded-2xl animate-fade-in relative overflow-hidden">
            <!-- Pulsing neon gradient bar -->
            <div class="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary to-accent"></div>
            
            <div class="flex items-center gap-2 mb-1.5">
              <span class="relative flex h-2 w-2">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
              </span>
              <span class="text-xs font-bold text-accent uppercase tracking-wider font-sans">
                {{ narrator.author }}
              </span>
            </div>
            
            <p class="text-xs text-white leading-relaxed font-sans">
              {{ narrator.text }}<span class="inline-block w-1 h-3.5 bg-accent ml-0.5 animate-pulse"></span>
            </p>
          </div>
        </div>

        <!-- Chat History -->
        <div *ngFor="let msg of chatHistory$ | async" class="flex flex-col gap-1 animate-slide-up">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-1.5">
              <!-- Moderator badge -->
              <span 
                *ngIf="msg.isModerator" 
                class="px-1.5 py-0.5 rounded text-[8px] font-extrabold bg-accent/25 text-accent border border-accent/20 tracking-wider uppercase font-sans">
                MOD
              </span>
              
              <!-- User handle -->
              <span 
                [ngClass]="msg.isModerator ? 'text-accent' : 'text-indigo-200'"
                class="text-xs font-bold font-sans">
                &#64;{{ msg.user }}
              </span>
            </div>

            <!-- Time -->
            <span class="text-[9px] text-zinc-500 font-mono">
              {{ msg.timestamp | date:'HH:mm:ss' }}
            </span>
          </div>

          <!-- Comment content -->
          <div class="bg-white/[0.02] border border-white/5 px-3 py-2 rounded-xl text-xs text-zinc-300 leading-normal font-sans">
            {{ msg.text }}
          </div>
        </div>

        <!-- Empty state -->
        <div *ngIf="(chatHistory$ | async)?.length === 0" class="h-full flex flex-col items-center justify-center text-center py-10">
          <span class="text-zinc-600 text-3xl mb-2">💬</span>
          <p class="text-xs text-muted-foreground font-sans">Chat feed initialized. Listening to real-time events...</p>
        </div>
      </div>

      <!-- Send Input Bar -->
      <form (submit)="onSubmit()" class="flex gap-2 border-t border-border/60 pt-4">
        <input 
          type="text" 
          name="chatMsg"
          [(ngModel)]="newMessageText" 
          placeholder="Send a comment to the live hub..." 
          class="flex-1 px-4 py-3 rounded-xl glass-input text-xs"
          autocomplete="off"
          required
        />
        <button 
          type="submit" 
          class="px-4 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs tracking-wider active:scale-95 transition-all glow-primary font-sans">
          Send
        </button>
      </form>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
  `]
})
export class LiveChatComponent implements OnInit, AfterViewChecked {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  newMessageText = '';
  
  // Pinned typewriter narrative stream (using scan/reactive buffering)
  public narratorText$: Observable<NarratorAccumulator> = this.wsService.tokenStream$.pipe(
    scan((acc: NarratorAccumulator, packet: TokenPacket) => {
      if (packet.type === 'token_stream_start') {
        return { author: packet.author || 'AI Stream Narrator', text: '', done: false };
      }
      if (packet.type === 'token') {
        return {
          ...acc,
          text: acc.text + (packet.token || ''),
          done: !!packet.done
        };
      }
      return acc;
    }, { author: 'AI Stream Narrator', text: '', done: true }),
    startWith({ author: 'AI Stream Narrator', text: '', done: true })
  );

  // Unified chat history merge pipe (WS messages + completed typing logs)
  public chatHistory$: Observable<ChatMessage[]> = merge(
    this.wsService.chat$,
    // Detect done token streams, compile them, and push as moderator chat messages!
    this.wsService.tokenStream$.pipe(
      filter((packet): packet is TokenPacket => packet.type === 'token' || packet.type === 'token_stream_start'),
      scan((acc: { author: string; text: string; done: boolean; emit: boolean }, packet: TokenPacket) => {
        if (packet.type === 'token_stream_start') {
          return { author: packet.author || 'AI Stream Narrator', text: '', done: false, emit: false };
        }
        if (packet.type === 'token' && packet.done) {
          return { ...acc, done: true, emit: true };
        }
        if (packet.type === 'token') {
          return { ...acc, text: acc.text + (packet.token || ''), emit: false };
        }
        return acc;
      }, { author: 'AI Stream Narrator', text: '', done: true, emit: false }),
      filter(state => state.emit),
      map(state => ({
        id: 'narrator-' + Date.now(),
        user: state.author,
        text: state.text,
        timestamp: new Date().toISOString(),
        isModerator: true
      } as ChatMessage))
    )
  ).pipe(
    scan((acc: ChatMessage[], msg: ChatMessage) => {
      // Append and limit logs length to 40 items to preserve layout performance
      const next = [...acc, msg];
      return next.slice(-40);
    }, [] as ChatMessage[]),
    startWith([] as ChatMessage[])
  );

  constructor(private wsService: WebsocketService) {}

  ngOnInit(): void {}

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  onSubmit(): void {
    if (!this.newMessageText.trim()) return;

    // Grab username from session
    const username = localStorage.getItem('harsh_username') || 'anonymous_user';
    
    // Broadcast chat packet
    this.wsService.sendChatMessage(username, this.newMessageText);
    
    this.newMessageText = '';
  }

  private scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }
}
