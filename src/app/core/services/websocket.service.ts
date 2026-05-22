import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject, Subscription, interval, of, timer } from 'rxjs';
import { catchError, delay, delayWhen, filter, map, retry, retryWhen, share, take, tap } from 'rxjs/operators';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';

export type ConnectionStatus = 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'RECONNECTING' | 'FALLBACK';

export interface TelemetryMetrics {
  bitrate: number;
  latency: number;
  fps: number;
  viewers: number;
  cpu: number;
  memory: number;
}

export interface ChatMessage {
  id: string;
  user: string;
  text: string;
  timestamp: string;
  isModerator: boolean;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

export interface PollData {
  id: string;
  question: string;
  options: PollOption[];
  totalVotes: number;
}

export interface TokenPacket {
  type: 'token_stream_start' | 'token';
  id: string;
  author?: string;
  token?: string;
  done?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class WebsocketService implements OnDestroy {
  private wsUrl = 'ws://localhost:8080';
  private socket$!: WebSocketSubject<any> | null;
  
  // Connection state indicators
  private statusSubject = new BehaviorSubject<ConnectionStatus>('DISCONNECTED');
  public status$ = this.statusSubject.asObservable();

  private modeSubject = new BehaviorSubject<'WEBSOCKET' | 'FALLBACK'>('WEBSOCKET');
  public mode$ = this.modeSubject.asObservable();

  // Central stream incoming messages
  private messagesSubject = new Subject<any>();
  public messages$ = this.messagesSubject.asObservable().pipe(share());

  // Subscription manager
  private wsSubscription?: Subscription;
  private fallbackSubscription?: Subscription;
  private heartbeatSubscription?: Subscription;

  // Reconnection variables
  private reconnectIntervals = [1000, 2000, 4000, 8000, 15000]; // exponential backoff
  private reconnectAttempt = 0;
  private isConnecting = false;

  // Multiplexed public streams
  public telemetry$: Observable<TelemetryMetrics> = this.messages$.pipe(
    filter(m => m.type === 'telemetry'),
    map(m => m.metrics)
  );

  public chat$: Observable<ChatMessage> = this.messages$.pipe(
    filter(m => m.type === 'chat'),
    map(m => m.message)
  );

  public poll$: Observable<PollData> = this.messages$.pipe(
    filter(m => m.type === 'poll_update'),
    map(m => m.poll)
  );

  public reaction$: Observable<string> = this.messages$.pipe(
    filter(m => m.type === 'reaction'),
    map(m => m.emoji)
  );

  public tokenStream$: Observable<TokenPacket> = this.messages$.pipe(
    filter(m => m.type === 'token' || m.type === 'token_stream_start')
  );

  constructor() {
    this.connect();
  }

  /**
   * Establish WebSocket Connection
   */
  public connect(): void {
    if (this.socket$ || this.isConnecting) return;
    
    this.isConnecting = true;
    this.statusSubject.next(this.reconnectAttempt > 0 ? 'RECONNECTING' : 'CONNECTING');
    this.modeSubject.next('WEBSOCKET');

    // Tear down any existing fallback
    this.stopFallbackStream();

    this.socket$ = webSocket({
      url: this.wsUrl,
      openObserver: {
        next: () => {
          console.log('[WebsocketService] Connection successfully established');
          this.statusSubject.next('CONNECTED');
          this.isConnecting = false;
          this.reconnectAttempt = 0;
          this.startHeartbeat();
        }
      },
      closeObserver: {
        next: (closeEvent) => {
          console.warn('[WebsocketService] Connection closed:', closeEvent);
          this.socket$ = null;
          this.isConnecting = false;
          this.stopHeartbeat();
          this.handleDisconnection();
        }
      }
    });

    this.wsSubscription = this.socket$.subscribe({
      next: (msg) => {
        this.messagesSubject.next(msg);
      },
      error: (err) => {
        console.error('[WebsocketService] Connection error:', err);
        this.socket$ = null;
        this.isConnecting = false;
        this.stopHeartbeat();
        this.handleDisconnection();
      }
    });
  }

  /**
   * Disconnect completely
   */
  public disconnect(): void {
    this.stopHeartbeat();
    this.stopFallbackStream();
    
    if (this.wsSubscription) {
      this.wsSubscription.unsubscribe();
      this.wsSubscription = undefined;
    }
    
    if (this.socket$) {
      this.socket$.complete();
      this.socket$ = null;
    }
    
    this.statusSubject.next('DISCONNECTED');
    this.reconnectAttempt = 0;
  }

  /**
   * Safe Send action
   */
  public send(type: string, payload: any = {}): void {
    if (this.modeSubject.value === 'FALLBACK') {
      // Simulate client interaction directly in fallback mode!
      this.handleFallbackIncoming(type, payload);
      return;
    }

    if (this.socket$ && this.statusSubject.value === 'CONNECTED') {
      this.socket$.next({ type, ...payload });
    } else {
      console.warn('[WebsocketService] Cannot send message, socket is inactive');
    }
  }

  /**
   * Client helper methods
   */
  public sendChatMessage(user: string, text: string, isModerator: boolean = false): void {
    this.send('chat', { user, text, isModerator });
  }

  public sendReaction(emoji: string): void {
    this.send('reaction', { emoji });
  }

  public sendVote(optionId: string): void {
    this.send('vote', { optionId });
  }

  /**
   * Handles disconnections and schedules retries with exponential backoff.
   * If all retries are exhausted, falls back to local client-side simulation.
   */
  private handleDisconnection(): void {
    this.statusSubject.next('DISCONNECTED');
    
    if (this.reconnectAttempt < this.reconnectIntervals.length) {
      const delayTime = this.reconnectIntervals[this.reconnectAttempt];
      console.log(`[WebsocketService] Scheduling reconnect in ${delayTime}ms (Attempt ${this.reconnectAttempt + 1})`);
      
      this.statusSubject.next('RECONNECTING');
      
      timer(delayTime).subscribe(() => {
        this.reconnectAttempt++;
        this.connect();
      });
    } else {
      console.error('[WebsocketService] Reconnection attempts exhausted. Entering Resilient Fallback Mode.');
      this.startFallbackStream();
    }
  }

  /**
   * Local Heartbeat to keep connection alive and detect half-open sockets
   */
  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatSubscription = interval(15000).subscribe(() => {
      this.send('heartbeat');
    });
  }

  private stopHeartbeat(): void {
    if (this.heartbeatSubscription) {
      this.heartbeatSubscription.unsubscribe();
      this.heartbeatSubscription = undefined;
    }
  }

  /**
   * ==========================================
   * RESILIENT FALLBACK MODE (CLIENT GENERATOR)
   * ==========================================
   */
  private fallbackPoll = {
    id: "fallback-poll-1",
    question: "Which RxJS operator is best for flattening a stream while cancelling previous inner streams? (FALLBACK MODE)",
    options: [
      { id: "a", text: "mergeMap", votes: 21 },
      { id: "b", text: "concatMap", votes: 14 },
      { id: "c", text: "switchMap", votes: 85 },
      { id: "d", text: "exhaustMap", votes: 33 }
    ],
    totalVotes: 153
  };

  private startFallbackStream(): void {
    this.stopFallbackStream();
    this.statusSubject.next('FALLBACK');
    this.modeSubject.next('FALLBACK');

    console.log('[WebsocketService] Resilient Fallback Engine initialized.');

    // 1. Instantly send Welcome and Poll state
    timer(100).subscribe(() => {
      this.messagesSubject.next({
        type: 'welcome',
        message: 'Welcome to HarshStream! [Running in Resilient Fallback Engine]'
      });
      this.messagesSubject.next({
        type: 'poll_update',
        poll: this.fallbackPoll
      });
    });

    const fallbackSubs = new Subscription();

    // 2. Generate telemetry metrics every 1 sec
    const telemetrySub = interval(1000).subscribe(() => {
      this.messagesSubject.next({
        type: 'telemetry',
        metrics: {
          bitrate: 4200 + Math.floor(Math.random() * 400) - 200,
          latency: 0, // client local simulation
          fps: 60,
          viewers: 954 + Math.floor(Math.random() * 8) - 4,
          cpu: 5 + Math.floor(Math.random() * 5),
          memory: 0.82 + (Math.random() * 0.03)
        }
      });
    });
    fallbackSubs.add(telemetrySub);

    // 3. Generate mock chat comments every 5 seconds
    const usernames = ['local_coder', 'reactive_wanderer', 'angular_fan', 'rxjs_tester', 'css_artist'];
    const texts = [
      '[Fallback] Real server offline, but the app fallback works beautifully!',
      '[Fallback] switchMap is definitely the way to go.',
      '[Fallback] Using async pipe avoids memory leaks here.',
      '[Fallback] Super smooth animations even in client-only mode!',
      '[Fallback] Beautiful UI gradients. Slate/Indigo look outstanding.'
    ];

    const chatSub = interval(5000).subscribe(() => {
      const user = usernames[Math.floor(Math.random() * usernames.length)];
      const text = texts[Math.floor(Math.random() * texts.length)];
      this.messagesSubject.next({
        type: 'chat',
        message: {
          id: 'msg-fallback-' + Date.now(),
          user,
          text,
          timestamp: new Date().toISOString(),
          isModerator: Math.random() > 0.8
        }
      });
    });
    fallbackSubs.add(chatSub);

    // 4. Generate AI Narrator streams every 30 seconds
    const narratorSub = interval(30000).subscribe(() => {
      this.triggerFallbackNarratorStream();
    });
    fallbackSubs.add(narratorSub);

    // Trigger initial narrator stream shortly after launch
    timer(3000).subscribe(() => this.triggerFallbackNarratorStream());

    this.fallbackSubscription = fallbackSubs;
  }

  private stopFallbackStream(): void {
    if (this.fallbackSubscription) {
      this.fallbackSubscription.unsubscribe();
      this.fallbackSubscription = undefined;
    }
  }

  private triggerFallbackNarratorStream(): void {
    const text = "HarshStream fallback engine is active. This typed narrative demonstrates our automated token buffering mechanism directly bound to Angular's structural async pipes.";
    const tokens = text.split(" ");
    let index = 0;

    this.messagesSubject.next({
      type: "token_stream_start",
      id: "fallback-narrator",
      author: "Local AI Narrator"
    });

    const typingTimer = interval(120).pipe(
      take(tokens.length + 1)
    ).subscribe(() => {
      if (index < tokens.length) {
        this.messagesSubject.next({
          type: 'token',
          id: 'fallback-narrator',
          token: tokens[index] + ' ',
          done: false
        });
        index++;
      } else {
        this.messagesSubject.next({
          type: 'token',
          id: 'fallback-narrator',
          token: '',
          done: true
        });
        typingTimer.unsubscribe();
      }
    });
  }

  /**
   * Simulate client events in fallback mode
   */
  private handleFallbackIncoming(type: string, payload: any): void {
    switch (type) {
      case 'chat':
        this.messagesSubject.next({
          type: 'chat',
          message: {
            id: 'msg-local-' + Date.now(),
            user: payload.user || 'anonymous',
            text: payload.text,
            timestamp: new Date().toISOString(),
            isModerator: payload.isModerator || false
          }
        });
        break;

      case 'reaction':
        this.messagesSubject.next({
          type: 'reaction',
          emoji: payload.emoji
        });
        break;

      case 'vote':
        const opt = this.fallbackPoll.options.find(o => o.id === payload.optionId);
        if (opt) {
          opt.votes++;
          this.fallbackPoll.totalVotes++;
          this.messagesSubject.next({
            type: 'poll_update',
            poll: this.fallbackPoll
          });
        }
        break;
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
