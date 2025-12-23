import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { MemberGuard } from './guards/member.guard';

export const routes: Routes = [
  { 
    path: '', 
    redirectTo: '/dashboard', 
    pathMatch: 'full'
  },
  { 
    path: 'auth', 
    loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule)
  },
  { 
    path: 'company', 
    loadChildren: () => import('./company/company.module').then(m => m.CompanyModule),
    canActivate: [AuthGuard]
  },
  { 
    path: 'crm', 
    loadChildren: () => import('./crm/crm.module').then(m => m.CrmModule),
    canActivate: [MemberGuard]
  },
  { 
    path: 'dashboard', 
    loadChildren: () => import('./dashboard/dashboard.module').then(m => m.DashboardModule),
    canActivate: [AuthGuard]
  },
  { 
    path: 'api-keys', 
    loadChildren: () => import('./api-keys/api-keys.module').then(m => m.ApiKeysModule),
    canActivate: [MemberGuard]
  },
  { path: '**', redirectTo: '/auth/login' }
];
