import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

export interface SessionMetadata {
  id: string;
  streamer: string;
  streamerBio: string;
  title: string;
  description: string;
  category: string;
  status: string;
  tags: string[];
  viewerCount: number;
}

export interface ChannelGuidelines {
  guidelines: string[];
  fetchedAt: string;
  source: string;
}

@Injectable({
  providedIn: 'root'
})
export class SessionService {
  private apiUrl = 'http://localhost:8080/api';

  private usernameSubject = new BehaviorSubject<string | null>(localStorage.getItem('harsh_username'));
  public username$ = this.usernameSubject.asObservable();

  private passcodeSubject = new BehaviorSubject<string | null>(localStorage.getItem('harsh_passcode'));
  public passcode$ = this.passcodeSubject.asObservable();

  // Local fallback mock session metadata in case REST endpoints are offline
  private fallbackMetadata: SessionMetadata = {
    id: "harsh-flux-101",
    streamer: "Harsh",
    streamerBio: "Independent Developer & Core Architect. Building highly scalable web systems, real-time messaging fabric, and interactive reactive visualization engines. (FALLBACK MODE)",
    title: "Reactive Architectures & Real-time WebSockets in Angular 17",
    description: "Deep-diving into advanced RxJS WebSocketSubject pipelines, custom async token streaming buffers, and structural guard architectures. Live coding and interactive polling.",
    category: "Technology & Software",
    status: "online",
    tags: ["Angular 17", "RxJS", "WebSockets", "TailwindCSS", "CSS Canvas"],
    viewerCount: 954
  };

  private fallbackGuidelines: ChannelGuidelines = {
    guidelines: [
      "[Fallback] Respect other developers in the chat - constructive feedback only.",
      "[Fallback] Keep discussion relevant to web engineering, reactive systems, and Angular patterns.",
      "[Fallback] Participate in the live polls and interactive quizzes to test your knowledge.",
      "[Fallback] No spamming. Enjoy the custom floating reaction animations!",
      "[Fallback] Session keys are temporary and valid only for the active stream window."
    ],
    fetchedAt: new Date().toISOString(),
    source: "Client Fallback Storage"
  };

  constructor(private http: HttpClient) {}

  /**
   * Log into the stream session
   */
  public joinSession(username: string, passcode: string): boolean {
    if (!username.trim() || !passcode.trim()) {
      return false;
    }
    
    // Set active local states
    localStorage.setItem('harsh_username', username.trim());
    localStorage.setItem('harsh_passcode', passcode.trim());
    
    this.usernameSubject.next(username.trim());
    this.passcodeSubject.next(passcode.trim());
    
    return true;
  }

  /**
   * Discard login state
   */
  public leaveSession(): void {
    localStorage.removeItem('harsh_username');
    localStorage.removeItem('harsh_passcode');
    
    this.usernameSubject.next(null);
    this.passcodeSubject.next(null);
  }

  /**
   * Check if user session credentials exist
   */
  public hasActiveSession(): boolean {
    return !!this.usernameSubject.value && !!this.passcodeSubject.value;
  }

  /**
   * Fetch live stream metadata details (HTTP endpoint with local fallback resilience)
   */
  public getSessionInfo(): Observable<SessionMetadata> {
    return this.http.get<SessionMetadata>(`${this.apiUrl}/session-info`).pipe(
      catchError(err => {
        console.warn('[SessionService] Failed to fetch session info from server REST API. Using fallback details.', err);
        return of(this.fallbackMetadata);
      })
    );
  }

  /**
   * Fetch stream guidelines (HTTP endpoint with local fallback resilience)
   */
  public getGuidelines(): Observable<ChannelGuidelines> {
    return this.http.get<ChannelGuidelines>(`${this.apiUrl}/static-guidelines`).pipe(
      catchError(err => {
        console.warn('[SessionService] Failed to fetch guidelines from server REST API. Using fallback rules.', err);
        return of(this.fallbackGuidelines);
      })
    );
  }
}
