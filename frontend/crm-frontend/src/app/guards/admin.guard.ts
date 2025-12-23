import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    console.log('AdminGuard: Checking authentication and permissions');

    if (!this.authService.isAuthenticated()) {
      console.warn('AdminGuard: User is not authenticated');
      this.router.navigate(['/auth/login'], { 
        queryParams: { returnUrl: state.url } 
      });
      return false;
    }

    const canInvite = this.authService.canInviteUsers();
    console.log('AdminGuard: User authentication status:', this.authService.isAuthenticated());
    console.log('AdminGuard: User can invite users:', canInvite);

    if (canInvite) {
      console.log('AdminGuard: Access granted');
      return true;
    } else {
      console.warn('AdminGuard: Insufficient permissions');
      this.router.navigate(['/dashboard'], {
        queryParams: { 
          error: 'insufficient_permissions',
          message: 'You need administrator privileges to access this feature.'
        }
      });
      return false;
    }
  }
}