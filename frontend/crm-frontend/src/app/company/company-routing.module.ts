import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RegisterCompanyComponent } from './register-company/register-company.component';
import { InviteUserComponent } from './invite-user/invite-user.component';
import { CompanyHomeComponent } from './company-home/company-home.component';
import { AdminGuard } from '../guards/admin.guard';

const routes: Routes = [
  { path: '', component: CompanyHomeComponent, canActivate: [AdminGuard] },
  { path: 'register-company', component: RegisterCompanyComponent, canActivate: [AdminGuard] },
  { path: 'invite-user', component: InviteUserComponent, canActivate: [AdminGuard] }
];

console.log('CompanyRoutingModule: Routes loaded', routes);

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
