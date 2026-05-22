import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../services/session.service';

export const streamAccessGuard: CanActivateFn = (route, state) => {
  const sessionService = inject(SessionService);
  const router = inject(Router);

  if (sessionService.hasActiveSession()) {
    return true;
  }

  console.warn('[streamAccessGuard] Access Denied. Active session credentials not found. Redirecting to Portal.');
  
  // Navigate to login welcome portal
  router.navigate(['/portal']);
  return false;
};
