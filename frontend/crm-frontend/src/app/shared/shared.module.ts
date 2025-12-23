import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { PaginationSizeSelectorComponent } from './pagination-size-selector.component';

@NgModule({
  declarations: [
    PaginationSizeSelectorComponent
  ],
  imports: [
    CommonModule,
    FormsModule
  ],
  exports: [
    PaginationSizeSelectorComponent
  ]
})
export class SharedModule { }