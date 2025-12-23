import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class MemberGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login'], { 
        queryParams: { returnUrl: state.url } 
      });
      return false;
    }

    if (this.authService.isMember()) {
      return true;
    } else {
      // Redirect to dashboard with an error message
      this.router.navigate(['/dashboard'], {
        queryParams: { 
          error: 'insufficient_permissions',
          message: 'You need member privileges to access this feature.'
        }
      });
      return false;
    }
  }
}