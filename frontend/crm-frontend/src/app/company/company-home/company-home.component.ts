import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-company-home',
  templateUrl: './company-home.component.html',
  styleUrls: ['./company-home.component.scss']
})
export class CompanyHomeComponent implements OnInit {

  constructor(
    private router: Router,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    // ...existing code...
  }

  onRegisterCompanyClick(): void {
    this.router.navigate(['/company/register-company']);
  }

  onInviteUserClick(): void {
    this.router.navigate(['/company/invite-user']);
  }
}