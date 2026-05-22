import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { WebsocketService } from '../../../../core/services/websocket.service';

@Component({
  selector: 'app-telemetry-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="glass-card rounded-2xl p-5 w-full relative overflow-hidden">
      <!-- Glow ambient background -->
      <div class="absolute -right-10 -bottom-10 w-36 h-36 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>

      <!-- Top row: Session state, indicators -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-border/60">
        <div class="flex items-center gap-2.5">
          <div class="relative flex h-2.5 w-2.5">
            <span 
              [ngClass]="{
                'bg-success': (status$ | async) === 'CONNECTED',
                'bg-amber-500': (status$ | async) === 'FALLBACK',
                'bg-indigo-500': (status$ | async) === 'CONNECTING' || (status$ | async) === 'RECONNECTING',
                'bg-red-500': (status$ | async) === 'DISCONNECTED'
              }"
              class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75">
            </span>
            <span 
              [ngClass]="{
                'bg-success': (status$ | async) === 'CONNECTED',
                'bg-amber-500': (status$ | async) === 'FALLBACK',
                'bg-indigo-500': (status$ | async) === 'CONNECTING' || (status$ | async) === 'RECONNECTING',
                'bg-red-500': (status$ | async) === 'DISCONNECTED'
              }"
              class="relative inline-flex rounded-full h-2.5 w-2.5">
            </span>
          </div>
          <span class="text-sm font-semibold tracking-wide text-white uppercase font-sans">
            Session Monitor
          </span>
        </div>

        <!-- Connection state badges -->
        <div class="flex items-center gap-2">
          <!-- Connection Mode: Real WS or Fallback -->
          <span 
            *ngIf="(mode$ | async) as mode"
            [ngClass]="mode === 'WEBSOCKET' ? 'bg-primary/10 text-accent border-primary/20 glow-primary' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'"
            class="text-[10px] font-bold px-2 py-0.5 rounded border">
            {{ mode === 'WEBSOCKET' ? 'WS: ENGAGED' : 'WS: OFFLINE (FALLBACK)' }}
          </span>

          <!-- WS State status -->
          <span 
            *ngIf="(status$ | async) as status"
            [ngClass]="{
              'bg-success/10 text-success border-success/20': status === 'CONNECTED',
              'bg-amber-500/10 text-amber-400 border-amber-500/20': status === 'FALLBACK',
              'bg-indigo-500/10 text-indigo-400 border-indigo-500/20': status === 'CONNECTING' || status === 'RECONNECTING',
              'bg-red-500/10 text-red-400 border-red-500/20': status === 'DISCONNECTED'
            }"
            class="text-[10px] font-bold px-2 py-0.5 rounded border uppercase">
            {{ status }}
          </span>
        </div>
      </div>

      <!-- Telemetry grid parameters -->
      <div class="grid grid-cols-2 md:grid-cols-6 gap-4">
        <!-- Viewers -->
        <div class="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
          <span class="text-[10px] font-medium text-muted-foreground uppercase">Active Viewers</span>
          <span class="text-lg font-bold text-white font-mono mt-1">
            {{ ((telemetry$ | async)?.viewers ?? 0) | number }}
          </span>
        </div>

        <!-- Bitrate -->
        <div class="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
          <span class="text-[10px] font-medium text-muted-foreground uppercase">Stream Bitrate</span>
          <span class="text-lg font-bold text-indigo-300 font-mono mt-1">
            {{ (telemetry$ | async)?.bitrate ?? 0 }} <span class="text-xs text-muted-foreground font-normal">Kbps</span>
          </span>
        </div>

        <!-- FPS -->
        <div class="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
          <span class="text-[10px] font-medium text-muted-foreground uppercase">Frame Rate</span>
          <span class="text-lg font-bold text-emerald-400 font-mono mt-1">
            {{ (telemetry$ | async)?.fps ?? 0 }} <span class="text-xs text-muted-foreground font-normal">FPS</span>
          </span>
        </div>

        <!-- Latency -->
        <div class="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
          <span class="text-[10px] font-medium text-muted-foreground uppercase">Ping Latency</span>
          <span class="text-lg font-bold text-cyan-400 font-mono mt-1">
            {{ (telemetry$ | async)?.latency ?? 0 }} <span class="text-xs text-muted-foreground font-normal">ms</span>
          </span>
        </div>

        <!-- CPU Load -->
        <div class="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
          <span class="text-[10px] font-medium text-muted-foreground uppercase">Server CPU</span>
          <span class="text-lg font-bold text-white font-mono mt-1">
            {{ (telemetry$ | async)?.cpu ?? 0 }}%
          </span>
        </div>

        <!-- Memory -->
        <div class="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
          <span class="text-[10px] font-medium text-muted-foreground uppercase">Server RAM</span>
          <span class="text-lg font-bold text-white font-mono mt-1">
            {{ ((telemetry$ | async)?.memory ?? 0) | number:'1.2-2' }} <span class="text-xs text-muted-foreground font-normal">GB</span>
          </span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
  `]
})
export class TelemetryBarComponent {
  public telemetry$ = this.wsService.telemetry$;
  public status$ = this.wsService.status$;
  public mode$ = this.wsService.mode$;

  constructor(private wsService: WebsocketService) {}
}
