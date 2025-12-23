import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-pagination-size-selector',
  template: `
    <div class="pagination-size-selector">
      <label for="pageSize" class="form-label">Items por página:</label>
      <select 
        id="pageSize" 
        class="form-select form-select-sm" 
        [value]="currentSize" 
        (change)="onPageSizeChangeEvent($event)">
        <option *ngFor="let size of sizes" [value]="size">{{ size }}</option>
      </select>
    </div>
  `,
  styleUrls: ['./pagination-size-selector.component.scss']
})
export class PaginationSizeSelectorComponent implements OnInit, OnChanges {
  @Input() sizes: number[] = [10, 25, 50, 100];
  @Input() currentSize: number = 10;
  @Output() sizeChange = new EventEmitter<number>();

  ngOnInit(): void {
    if (!this.sizes.includes(this.currentSize)) {
      this.currentSize = this.sizes[0] || 10;
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['currentSize']) {
      console.log('PaginationSizeSelector - currentSize changed from:', changes['currentSize'].previousValue, 'to:', changes['currentSize'].currentValue);
      setTimeout(() => {
        const selectElement = document.getElementById('pageSize') as HTMLSelectElement;
        if (selectElement) {
          selectElement.value = this.currentSize.toString();
        }
      }, 0);
    }
  }

  onPageSizeChange(selectedSize: number): void {
    this.currentSize = selectedSize;
    this.sizeChange.emit(selectedSize);
  }

  onPageSizeChangeEvent(event: Event): void {
    const selectedSize = +(event.target as HTMLSelectElement).value;
    this.onPageSizeChange(selectedSize);
  }
}