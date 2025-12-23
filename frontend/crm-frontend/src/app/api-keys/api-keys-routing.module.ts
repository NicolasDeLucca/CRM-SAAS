import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ManageKeysComponent } from './manage-keys/manage-keys.component';

const routes: Routes = [
  {
    path: '',
    component: ManageKeysComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ApiKeysRoutingModule { }
