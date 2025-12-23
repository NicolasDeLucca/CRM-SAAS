import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { CompanyRoutingModule } from './company-routing.module';
import { RegisterCompanyComponent } from './register-company/register-company.component';
import { InviteUserComponent } from './invite-user/invite-user.component';
import { CompanyHomeComponent } from './company-home/company-home.component';

@NgModule({
  declarations: [
    RegisterCompanyComponent,
    InviteUserComponent,
    CompanyHomeComponent
  ],
  imports: [
    CommonModule,
    CompanyRoutingModule,
    ReactiveFormsModule
  ]
})
export class CompanyModule { }
