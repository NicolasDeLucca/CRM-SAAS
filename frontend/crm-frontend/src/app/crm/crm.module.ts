import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { CrmRoutingModule } from './crm-routing.module';
import { AccountsComponent } from './accounts/accounts.component';
import { ContactsComponent } from './contacts/contacts.component';
import { OpportunitiesComponent } from './opportunities/opportunities.component';
import { SharedModule } from '../shared/shared.module';


@NgModule({
  declarations: [
    AccountsComponent,
    ContactsComponent,
    OpportunitiesComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    CrmRoutingModule
  ]
})
export class CrmModule { }
