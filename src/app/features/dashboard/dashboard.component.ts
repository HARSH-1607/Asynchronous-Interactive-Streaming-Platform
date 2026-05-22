import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { SessionMetadata, SessionService } from '../../core/services/session.service';
import { WebsocketService } from '../../core/services/websocket.service';
import { InteractivePollsComponent } from './components/interactive-polls/interactive-polls.component';
import { LiveChatComponent } from './components/live-chat/live-chat.component';
import { StreamPlayerComponent } from './components/stream-player/stream-player.component';
import { TelemetryBarComponent } from './components/telemetry-bar/telemetry-bar.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    StreamPlayerComponent,
    LiveChatComponent,
    TelemetryBarComponent,
    InteractivePollsComponent
  ],
  template: `
    <div class="min-h-screen relative flex flex-col bg-background text-foreground overflow-x-hidden">
      <!-- Background Ambient Elements -->
      <div class="absolute -top-40 right-10 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div class="absolute bottom-10 left-10 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none"></div>

      <!-- Top Premium Navigation Bar -->
      <header class="glass-panel border-b border-white/5 py-4 px-6 sticky top-0 z-40 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center glow-primary">
            <span class="text-white font-black text-sm tracking-tighter">H</span>
          </div>
          <span class="text-lg font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white to-indigo-200 uppercase font-sans">
            HarshStream
          </span>
        </div>

        <!-- Navigation Right: Handle and Disconnect -->
        <div class="flex items-center gap-4">
          <div class="flex flex-col items-end hidden md:flex font-sans">
            <span class="text-xs text-zinc-400">Authenticated user:</span>
            <span class="text-xs font-bold text-accent font-mono">&#64;{{ username }}</span>
          </div>
          
          <button 
            (click)="onDisconnect()"
            class="px-4 py-2 rounded-xl bg-white/5 hover:bg-destructive/15 border border-white/8 hover:border-destructive/30 text-xs font-semibold text-zinc-300 hover:text-red-400 active:scale-[0.97] transition-all font-sans">
            Disconnect
          </button>
        </div>
      </header>

      <!-- Main Station Layout Grid -->
      <main class="flex-1 max-w-[1600px] w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        <!-- Left Column: Video player, Info Cards, Telemetry (Span 8) -->
        <div class="col-span-1 lg:col-span-8 space-y-6">
          
          <!-- Stream canvas player component -->
          <app-stream-player></app-stream-player>

          <!-- Telemetry status dashboard -->
          <app-telemetry-bar></app-telemetry-bar>

          <!-- Stream Profile Info Metadata (Loaded via REST Endpoint with delayed skeleton) -->
          <div *ngIf="sessionInfo$ | async as info; else infoSkeleton" class="glass-card rounded-3xl p-6 relative overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-br from-white/[0.01] to-transparent pointer-events-none"></div>
            
            <div class="flex flex-col gap-4">
              <div>
                <h2 class="text-xl md:text-2xl font-extrabold text-white font-sans leading-tight">
                  {{ info.title }}
                </h2>
                
                <div class="flex flex-wrap items-center gap-2 mt-2">
                  <span class="text-xs font-bold text-accent font-sans">
                    {{ info.streamer }}
                  </span>
                  <span class="text-zinc-500 text-xs">•</span>
                  <span class="text-zinc-400 text-xs font-sans">
                    {{ info.category }}
                  </span>
                </div>
              </div>

              <p class="text-xs md:text-sm text-zinc-400 leading-relaxed font-sans border-t border-white/5 pt-4">
                {{ info.description }}
              </p>

              <!-- Tags container -->
              <div class="flex flex-wrap gap-2 mt-2">
                <span 
                  *ngFor="let tag of info.tags"
                  class="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white/5 border border-white/5 text-zinc-300 font-mono">
                  #{{ tag }}
                </span>
              </div>
            </div>
          </div>

          <!-- Skeletons template loader -->
          <ng-template #infoSkeleton>
            <div class="glass-card rounded-3xl p-6 space-y-4 animate-pulse">
              <div class="h-6 bg-white/5 rounded w-2/3"></div>
              <div class="h-4 bg-white/5 rounded w-1/3"></div>
              <div class="border-t border-white/5 pt-4 space-y-2">
                <div class="h-3.5 bg-white/5 rounded w-full"></div>
                <div class="h-3.5 bg-white/5 rounded w-5/6"></div>
              </div>
            </div>
          </ng-template>
        </div>

        <!-- Right Column: Live chat window, Interactive survey overlay (Span 4) -->
        <div class="col-span-1 lg:col-span-4 space-y-6">
          
          <!-- Survey quiz overlay component -->
          <app-interactive-polls></app-interactive-polls>

          <!-- Chat window logs component -->
          <app-live-chat></app-live-chat>

        </div>

      </main>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
  `]
})
export class DashboardComponent implements OnInit {
  username = '';
  sessionInfo$!: Observable<SessionMetadata>;

  constructor(
    private sessionService: SessionService,
    private wsService: WebsocketService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Safety redirect: double check that credentials exist
    if (!this.sessionService.hasActiveSession()) {
      this.router.navigate(['/portal']);
      return;
    }

    this.username = localStorage.getItem('harsh_username') || 'anonymous_user';
    
    // Connect to WebSocket if disconnected
    this.wsService.connect();

    // Trigger metadata fetch (interceptor caches it and intercepts it!)
    this.sessionInfo$ = this.sessionService.getSessionInfo();
  }

  onDisconnect(): void {
    console.log('[DashboardComponent] User logged out. Cleaning sessions.');
    this.wsService.disconnect();
    this.sessionService.leaveSession();
    this.router.navigate(['/portal']);
  }
}
