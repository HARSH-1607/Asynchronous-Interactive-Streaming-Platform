import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WebsocketService } from '../../../../core/services/websocket.service';

interface FloatingReaction {
  id: number;
  emoji: string;
  left: number;
}

@Component({
  selector: 'app-stream-player',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="glass-card rounded-3xl overflow-hidden relative w-full aspect-video group">
      
      <!-- Live Video Simulator Canvas -->
      <canvas #visualizerCanvas class="w-full h-full block bg-black"></canvas>

      <!-- Glass overlay headers -->
      <div class="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10">
          <span class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
          <span class="text-xs font-bold text-white uppercase tracking-wider font-mono">LIVE FEED</span>
        </div>
        
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 font-mono text-[10px] text-zinc-300">
          <span>1080p60</span>
          <span class="text-zinc-500">|</span>
          <span>H.264</span>
        </div>
      </div>

      <!-- Canvas grid / Camera lines -->
      <div class="absolute inset-0 border border-white/5 pointer-events-none">
        <div class="absolute top-1/2 left-0 right-0 h-px bg-white/[0.03]"></div>
        <div class="absolute left-1/2 top-0 bottom-0 w-px bg-white/[0.03]"></div>
      </div>

      <!-- Floating Reactions Container -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <span 
          *ngFor="let rect of floatingReactions" 
          [style.left.%]="rect.left" 
          class="floating-reaction">
          {{ rect.emoji }}
        </span>
      </div>

      <!-- Ambient Audio/Wave status display -->
      <div class="absolute bottom-16 left-6 right-6 flex items-center justify-between pointer-events-none">
        <div class="bg-black/55 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-2xl flex items-center gap-3">
          <div class="flex items-end gap-0.5 h-4 w-5">
            <span class="w-1 bg-accent rounded-sm animate-[pulseGlow_1.2s_infinite_ease-in-out]"></span>
            <span class="w-1 bg-accent rounded-sm animate-[pulseGlow_0.8s_infinite_ease-in-out_0.2s]"></span>
            <span class="w-1 bg-accent rounded-sm animate-[pulseGlow_1.5s_infinite_ease-in-out_0.4s]"></span>
            <span class="w-1 bg-accent rounded-sm animate-[pulseGlow_1.0s_infinite_ease-in-out_0.1s]"></span>
          </div>
          <span class="text-xs font-bold text-accent font-mono">AUDIO SYNCHRONIZED</span>
        </div>
      </div>

      <!-- Video Control Bar (Reactions list + Overlay toggles) -->
      <div class="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-4 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-between gap-4">
        <!-- Interactive reactions emission buttons -->
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-zinc-400 mr-1.5 hidden md:inline">React:</span>
          <button 
            *ngFor="let r of emojiOptions" 
            (click)="emitReaction(r)"
            class="w-10 h-10 rounded-xl bg-white/5 hover:bg-primary/20 hover:scale-110 active:scale-95 border border-white/10 hover:border-primary/40 text-lg flex items-center justify-center transition-all duration-200"
            [title]="'Send ' + r">
            {{ r }}
          </button>
        </div>

        <div class="text-xs text-zinc-400 font-medium">
          Click reaction to broadcast real-time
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
export class StreamPlayerComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('visualizerCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  
  floatingReactions: FloatingReaction[] = [];
  emojiOptions = ['👍', '❤️', '👏', '🔥', '😮'];
  
  private canvasAnimationId?: number;
  private reactionCount = 0;

  constructor(private wsService: WebsocketService) {
    // Subscribe to reaction stream using modern takeUntilDestroyed operator
    this.wsService.reaction$.pipe(takeUntilDestroyed()).subscribe({
      next: (emoji) => {
        this.spawnReaction(emoji);
      }
    });
  }

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.initCanvasAnimation();
  }

  /**
   * Broadcast click emission to WebSocket
   */
  emitReaction(emoji: string): void {
    this.wsService.sendReaction(emoji);
  }

  /**
   * Spawns floating reaction with random left positioning
   */
  private spawnReaction(emoji: string): void {
    const id = ++this.reactionCount;
    const left = 10 + Math.random() * 80; // keep inside screen bounds
    
    this.floatingReactions.push({ id, emoji, left });

    // Clean up from memory after CSS animation completes
    setTimeout(() => {
      this.floatingReactions = this.floatingReactions.filter(r => r.id !== id);
    }, 2400);
  }

  /**
   * High-fidelity HTML5 Canvas rendering engine
   */
  private initCanvasAnimation(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize canvas properly to avoid coordinate compression
    const resizeCanvas = () => {
      canvas.width = canvas.clientWidth * window.devicePixelRatio;
      canvas.height = canvas.clientHeight * window.devicePixelRatio;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Sine-wave states
    let angle = 0;
    const barCount = 48;
    const bars: { x: number; targetH: number; currentH: number }[] = [];
    
    for (let i = 0; i < barCount; i++) {
      bars.push({ x: i, targetH: 0, currentH: 0 });
    }

    const render = () => {
      if (!ctx || !canvas) return;

      const w = canvas.width;
      const h = canvas.height;
      
      // Clear with dark space backdrop gradient
      ctx.fillStyle = '#060814';
      ctx.fillRect(0, 0, w, h);

      // Render glowing ambient circles in the center
      const centerX = w / 2;
      const centerY = h / 2;
      const radiusLimit = Math.min(w, h) * 0.35;
      
      angle += 0.015;
      const pulseFactor = Math.sin(angle) * 10;
      
      const radGrad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, radiusLimit + pulseFactor);
      radGrad.addColorStop(0, 'rgba(99, 102, 241, 0.08)');
      radGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.03)');
      radGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radiusLimit + pulseFactor, 0, Math.PI * 2);
      ctx.fill();

      // Draw futuristic concentric orbits
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1;
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, radiusLimit * 0.5 + pulseFactor * 0.3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(centerX, centerY, radiusLimit * 0.8 + pulseFactor * 0.6, 0, Math.PI * 2);
      ctx.stroke();

      // Render tech oscilloscope grids
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.04)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < w; x += 60) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += 60) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Render Audio Visualizer bars
      const startX = w * 0.15;
      const totalWidth = w * 0.7;
      const barWidth = (totalWidth / barCount) * 0.75;
      const barSpacing = (totalWidth / barCount) * 0.25;

      ctx.lineWidth = 2;
      
      bars.forEach((bar, idx) => {
        // Change targets randomly to simulate voice volume
        if (Math.random() > 0.88) {
          bar.targetH = 20 + Math.random() * (h * 0.45);
        }
        
        // Dampen heights smoothly
        bar.currentH += (bar.targetH - bar.currentH) * 0.12;
        bar.targetH *= 0.95; // decay

        const xPos = startX + idx * (barWidth + barSpacing);
        const yPos = h * 0.75 - bar.currentH / 2;

        // Draw visualizer bar
        const gradient = ctx.createLinearGradient(xPos, yPos, xPos, yPos + bar.currentH);
        
        // Gradient color palette transition (indigo -> violet -> cyan)
        gradient.addColorStop(0, '#06b6d4'); // Cyan accent
        gradient.addColorStop(0.5, '#8b5cf6'); // Violet
        gradient.addColorStop(1, '#6366f1'); // Indigo

        ctx.fillStyle = gradient;
        
        // Draw round capsules
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(xPos, yPos, barWidth, bar.currentH, barWidth / 2);
        } else {
          ctx.rect(xPos, yPos, barWidth, bar.currentH);
        }
        ctx.fill();
      });

      // Render sine oscilloscope line
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      
      let isFirst = true;
      for (let x = 0; x < w; x += 4) {
        const sineVal = Math.sin(x * 0.005 + angle * 2) * Math.cos(x * 0.002) * (h * 0.08);
        const yPos = h * 0.25 + sineVal;
        
        if (isFirst) {
          ctx.moveTo(x, yPos);
          isFirst = false;
        } else {
          ctx.lineTo(x, yPos);
        }
      }
      ctx.stroke();

      this.canvasAnimationId = requestAnimationFrame(render);
    };

    render();
  }

  ngOnDestroy(): void {
    if (this.canvasAnimationId) {
      cancelAnimationFrame(this.canvasAnimationId);
    }
  }
}
