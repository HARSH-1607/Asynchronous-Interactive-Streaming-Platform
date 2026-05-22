import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChannelGuidelines, SessionService } from '../../core/services/session.service';

@Component({
  selector: 'app-portal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen relative flex items-center justify-center p-6 overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/40 via-background to-background">
      
      <!-- Premium Ambient Light Elements -->
      <div class="absolute -top-40 -left-40 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div class="absolute -bottom-40 -right-40 w-96 h-96 bg-accent/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div class="w-full max-w-4xl grid md:grid-cols-12 gap-8 z-10 animate-slide-up">
        
        <!-- Welcome Brand and Caching Guidelines (Left Panel) -->
        <div class="md:col-span-7 flex flex-col justify-between p-8 glass-card rounded-3xl relative overflow-hidden group">
          <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-50 pointer-events-none"></div>
          
          <div>
            <div class="flex items-center gap-3 mb-6">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-primary/20 text-accent border border-primary/30 glow-primary tracking-wide">
                v1.2.0 LIVE
              </span>
              <span class="w-2 h-2 rounded-full bg-success animate-pulse"></span>
            </div>

            <h1 class="text-4xl md:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-accent mb-4 font-sans">
              HarshStream
            </h1>
            <p class="text-muted-foreground text-sm md:text-base leading-relaxed mb-8">
              Experience the next generation of real-time asynchronous streaming, full-duplex interactive hubs, and token-buffered reactive channels. Powered by Angular 17.
            </p>
          </div>

          <!-- Channel Guidelines with Interceptor Profiler -->
          <div class="mt-4">
            <div class="flex items-center justify-between mb-4 border-b border-border/60 pb-2">
              <h2 class="text-sm font-semibold tracking-wide text-indigo-300 uppercase">
                Channel Guidelines
              </h2>
              <!-- Dynamic Refresh to demo Cache Hits vs Misses! -->
              <button 
                (click)="fetchGuidelines(true)" 
                class="text-xs text-accent hover:text-accent/80 flex items-center gap-1 transition-colors px-2 py-1 rounded hover:bg-white/5"
                title="Refresh triggers interceptor. Cache TTL is 25s">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H12v3" />
                </svg>
                Sync Rules
              </button>
            </div>

            <!-- Loader Skeletons (demonstrates Interceptor simulated delay) -->
            <div *ngIf="loadingGuidelines" class="space-y-3">
              <div class="h-4 bg-white/5 rounded w-3/4 animate-pulse"></div>
              <div class="h-4 bg-white/5 rounded w-5/6 animate-pulse"></div>
              <div class="h-4 bg-white/5 rounded w-2/3 animate-pulse"></div>
            </div>

            <!-- Loaded Guidelines -->
            <div *ngIf="!loadingGuidelines && guidelinesData" class="space-y-3">
              <ul class="space-y-2 text-xs text-muted-foreground">
                <li *ngFor="let rule of guidelinesData.guidelines" class="flex items-start gap-2 leading-relaxed">
                  <span class="text-primary mt-0.5">•</span>
                  <span>{{ rule }}</span>
                </li>
              </ul>
              
              <div class="flex items-center justify-between text-[10px] text-muted-foreground/60 mt-4 border-t border-white/5 pt-2">
                <span>Origin: <span class="text-indigo-400 font-mono">{{ guidelinesData.source }}</span></span>
                <span>Stamp: {{ guidelinesData.fetchedAt | date:'HH:mm:ss' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Join Form (Right Panel) -->
        <div class="md:col-span-5 flex flex-col justify-center p-8 glass-card rounded-3xl relative">
          <h2 class="text-2xl font-bold text-white mb-2">Access Station</h2>
          <p class="text-muted-foreground text-xs mb-6">Enter your stream handle and authorization passcode to authenticate.</p>

          <form (submit)="onSubmit()" class="space-y-4">
            <div>
              <label for="username" class="block text-xs font-semibold text-indigo-200 mb-1.5 uppercase tracking-wider">Username</label>
              <input 
                type="text" 
                id="username" 
                name="username" 
                [(ngModel)]="username" 
                placeholder="e.g. dev_commander" 
                class="w-full px-4 py-3 rounded-xl glass-input text-sm"
                required
                autocomplete="off"
              />
            </div>

            <div>
              <label for="passcode" class="block text-xs font-semibold text-indigo-200 mb-1.5 uppercase tracking-wider">Passcode</label>
              <input 
                type="password" 
                id="passcode" 
                name="passcode" 
                [(ngModel)]="passcode" 
                placeholder="Enter access key (e.g. 12345)" 
                class="w-full px-4 py-3 rounded-xl glass-input text-sm"
                required
              />
            </div>

            <div *ngIf="errorMessage" class="text-xs text-destructive bg-destructive/10 border border-destructive/20 px-3 py-2.5 rounded-xl animate-fade-in">
              {{ errorMessage }}
            </div>

            <button 
              type="submit" 
              class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 font-semibold text-sm tracking-wide shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] transition-all glow-primary text-white mt-2">
              Unlock Streaming Canvas
            </button>
          </form>
        </div>

      </div>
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
export class PortalComponent implements OnInit {
  username = '';
  passcode = '';
  errorMessage = '';
  loadingGuidelines = false;
  guidelinesData: ChannelGuidelines | null = null;

  constructor(
    private sessionService: SessionService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // If they already have an active session, skip portal
    if (this.sessionService.hasActiveSession()) {
      this.router.navigate(['/dashboard']);
      return;
    }
    this.fetchGuidelines(false);
  }

  fetchGuidelines(bypassCacheLog = false): void {
    this.loadingGuidelines = true;
    this.sessionService.getGuidelines().subscribe({
      next: (data) => {
        this.guidelinesData = data;
        this.loadingGuidelines = false;
      },
      error: () => {
        this.loadingGuidelines = false;
      }
    });
  }

  onSubmit(): void {
    if (!this.username.trim()) {
      this.errorMessage = 'Please input a username handle.';
      return;
    }
    if (!this.passcode.trim()) {
      this.errorMessage = 'Passcode required to authenticate.';
      return;
    }

    const success = this.sessionService.joinSession(this.username, this.passcode);
    if (success) {
      console.log(`[PortalComponent] Successfully authenticated user: ${this.username}`);
      this.router.navigate(['/dashboard']);
    } else {
      this.errorMessage = 'Authentication failed. Please verify credentials.';
    }
  }
}
