import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PollData, WebsocketService } from '../../../../core/services/websocket.service';

@Component({
  selector: 'app-interactive-polls',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="poll$ | async as poll" class="glass-card rounded-3xl p-5 w-full relative overflow-hidden">
      <!-- Ambient decorative glow -->
      <div class="absolute -right-10 -top-10 w-36 h-36 bg-accent/5 rounded-full blur-2xl pointer-events-none"></div>

      <!-- Header -->
      <div class="flex items-center justify-between pb-3 border-b border-border/60 mb-4">
        <div class="flex items-center gap-2">
          <span class="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"></span>
          <h4 class="text-xs font-bold text-white tracking-wide uppercase font-sans">Interactive Live Poll</h4>
        </div>
        <span 
          *ngIf="votedOptionId"
          class="text-[9px] px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/20 font-extrabold uppercase font-sans tracking-wider">
          VOTE RECORDED
        </span>
      </div>

      <!-- Question -->
      <p class="text-sm font-bold text-indigo-100 leading-snug mb-4 font-sans">
        {{ poll.question }}
      </p>

      <!-- Option Cards -->
      <div class="space-y-2.5">
        <button 
          *ngFor="let opt of poll.options"
          (click)="castVote(poll.id, opt.id)"
          [disabled]="!!votedOptionId"
          [ngClass]="{
            'border-primary/40 bg-primary/5 hover:border-primary/40': !votedOptionId,
            'border-white/5 bg-white/[0.01] cursor-default': votedOptionId && votedOptionId !== opt.id,
            'border-accent bg-accent/10 cursor-default glow-accent': votedOptionId && votedOptionId === opt.id
          }"
          class="w-full text-left px-4 py-3 rounded-xl border text-xs font-sans relative overflow-hidden transition-all duration-200 group flex flex-col justify-between">
          
          <!-- Animated Progress Bar (renders when voted!) -->
          <div 
            *ngIf="votedOptionId"
            [style.width.%]="getPercent(opt.votes, poll.totalVotes)"
            class="absolute inset-y-0 left-0 bg-white/[0.03] transition-all duration-500 pointer-events-none">
          </div>

          <div class="flex items-center justify-between w-full z-10 relative">
            <span [ngClass]="votedOptionId === opt.id ? 'text-accent font-bold' : 'text-zinc-300'" class="font-medium">
              {{ opt.text }}
            </span>
            
            <span *ngIf="votedOptionId" class="font-bold text-indigo-300 font-mono">
              {{ getPercent(opt.votes, poll.totalVotes) }}%
            </span>
          </div>

          <!-- Mini subtext showing individual vote counts -->
          <span *ngIf="votedOptionId" class="text-[9px] text-zinc-500 font-mono mt-1 relative z-10">
            {{ opt.votes }} votes
          </span>
        </button>
      </div>

      <!-- Footer voting tally metadata -->
      <div *ngIf="poll.totalVotes" class="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[9px] text-zinc-500 font-mono">
        <span>Total session responses: {{ poll.totalVotes }}</span>
        <span>Poll ID: {{ poll.id }}</span>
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
export class InteractivePollsComponent implements OnInit {
  // Directly bind websocket poll stream
  public poll$: Observable<PollData>;
  
  // Track client vote choice locally (per poll ID)
  private currentPollId: string | null = null;
  public votedOptionId: string | null = null;

  constructor(private wsService: WebsocketService) {
    this.poll$ = this.wsService.poll$.pipe(
      tap(poll => {
        // If poll changes, reset client voting choice!
        if (this.currentPollId !== poll.id) {
          this.currentPollId = poll.id;
          this.votedOptionId = null;
        }
      })
    );
  }

  ngOnInit(): void {}

  castVote(pollId: string, optionId: string): void {
    if (this.votedOptionId) return;

    this.votedOptionId = optionId;
    this.wsService.sendVote(optionId);
  }

  getPercent(votes: number, total: number): number {
    if (!total) return 0;
    return Math.round((votes / total) * 100);
  }
}
