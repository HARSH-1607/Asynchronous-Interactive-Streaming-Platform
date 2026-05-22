import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { of } from 'rxjs';
import { delay, tap } from 'rxjs/operators';
import { SessionService } from '../services/session.service';

// In-memory cache store for HTTP GET results
const httpCache = new Map<string, { response: HttpResponse<any>; timestamp: number }>();
const CACHE_MAX_AGE = 25000; // Cache TTL is 25 seconds

export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionService = inject(SessionService);
  const passcode = localStorage.getItem('harsh_passcode');

  // 1. Inject Authorization header if credentials exist
  let clonedRequest = req;
  if (passcode) {
    clonedRequest = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${passcode}`)
    });
  }

  const startTime = Date.now();
  console.log(`[sessionInterceptor] Outgoing HTTP Request: ${req.method} ${req.url}`);

  // 2. Cache Interceptor check: only cache guidelines queries to demonstrate caching
  if (req.method === 'GET' && req.url.includes('static-guidelines')) {
    const cachedEntry = httpCache.get(req.url);
    
    if (cachedEntry) {
      const isExpired = Date.now() - cachedEntry.timestamp > CACHE_MAX_AGE;
      if (!isExpired) {
        console.log(`[sessionInterceptor] Cache Hit! Returning cached resource for: ${req.url}`);
        // Return a mock delayed observable to emulate memory cache read
        return of(cachedEntry.response).pipe(delay(80));
      }
      console.log(`[sessionInterceptor] Cache expired for: ${req.url}. Refetching...`);
    }
  }

  // 3. Forward request with dynamic logging and simulated network latency for UI skeletons
  return next(clonedRequest).pipe(
    delay(300), // Injects simulated latency (300ms) to showcase smooth skeleton loading designs
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          const duration = Date.now() - startTime;
          console.log(`[sessionInterceptor] HTTP Success: ${req.url} responded in ${duration}ms`);

          // Cache GET requests targeting guidelines
          if (req.method === 'GET' && req.url.includes('static-guidelines')) {
            httpCache.set(req.url, {
              response: event,
              timestamp: Date.now()
            });
            console.log(`[sessionInterceptor] Successfully cached GET resource: ${req.url}`);
          }
        }
      },
      error: (err) => {
        const duration = Date.now() - startTime;
        console.error(`[sessionInterceptor] HTTP Failure: ${req.url} failed after ${duration}ms:`, err);
      }
    })
  );
};
