import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from './services/auth.service';
import { AuthUser } from './models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  title = 'CRM Sistema';
  showNavigation = false;
  currentUser: AuthUser | null = null;

  constructor(
    private router: Router,
    public authService: AuthService
  ) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });

    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event) => {
      this.showNavigation = this.authService.isAuthenticated() && !event.url.includes('/auth');
    });

    this.showNavigation = this.authService.isAuthenticated() && !this.router.url.includes('/auth');
  }

  getUserRoleDisplay(): string {
    return this.authService.getUserRoleDisplay();
  }

  logout(event: Event) {
    event.preventDefault();
    console.log('Logout button clicked');
    this.authService.logout();
  }
}
