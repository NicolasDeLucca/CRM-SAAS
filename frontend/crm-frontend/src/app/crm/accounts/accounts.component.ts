import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CrmService } from '../../services/crm.service';
import { Account, CreateAccountRequest, UpdateAccountRequest, PaginatedResponse, PaginationParams } from '../../models';

@Component({
  selector: 'app-accounts',
  templateUrl: './accounts.component.html',
  styleUrl: './accounts.component.scss'
})
export class AccountsComponent implements OnInit {
  accounts: Account[] = [];
  selectedAccount: Account | null = null;
  accountForm: FormGroup;
  isLoading = false;
  isFormVisible = false;
  isEditing = false;
  errorMessage = '';
  successMessage = '';
  
  // Pagination properties
  currentPage = 1;
  pageSize = 10;
  totalElements = 0;
  totalPages = 0;
  hasNext = false;
  hasPrevious = false;

  constructor(
    private crmService: CrmService,
    private fb: FormBuilder
  ) {
    this.accountForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      industry: ['', [Validators.minLength(2)]],
      address: ['', [Validators.minLength(5)]],
      employees: ['', [Validators.min(1)]],
      website: ['', [Validators.pattern('https?://.+')]]
    });
  }

  ngOnInit() {
    this.loadAccounts();
  }

  loadAccounts() {
    this.isLoading = true;
    const params: PaginationParams = {
      page: this.currentPage,
      size: this.pageSize
    };

    this.crmService.getAccountsPaginated(params).subscribe({
      next: (response: PaginatedResponse<Account>) => {
        this.accounts = response.content;
        this.totalElements = response.totalElements;
        this.totalPages = response.totalPages;
        this.currentPage = response.currentPage;
        this.pageSize = response.pageSize;
        this.hasNext = response.hasNext;
        this.hasPrevious = response.hasPrevious;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.message;
        this.isLoading = false;
      }
    });
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.loadAccounts();
  }

  onPageSizeChange(size: number) {
    this.pageSize = size;
    this.currentPage = 1; // Reset to first page when changing page size
    this.loadAccounts();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    const half = Math.floor(maxPagesToShow / 2);
    
    let start = Math.max(1, this.currentPage - half);
    let end = Math.min(this.totalPages, start + maxPagesToShow - 1);
    
    if (end - start + 1 < maxPagesToShow) {
      start = Math.max(1, end - maxPagesToShow + 1);
    }
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  showCreateForm() {
    this.isFormVisible = true;
    this.isEditing = false;
    this.selectedAccount = null;
    this.accountForm.reset();
    this.clearMessages();
  }

  showEditForm(account: Account) {
    this.isFormVisible = true;
    this.isEditing = true;
    this.selectedAccount = account;
    this.accountForm.patchValue({
      name: account.name,
      industry: account.industry || '',
      address: account.address || '',
      employees: account.employees || '',
      website: account.website || ''
    });
    this.clearMessages();
  }

  hideForm() {
    this.isFormVisible = false;
    this.isEditing = false;
    this.selectedAccount = null;
    this.accountForm.reset();
    this.clearMessages();
  }

  onSubmit() {
    if (this.accountForm.valid) {
      this.isLoading = true;
      this.clearMessages();

      if (this.isEditing && this.selectedAccount) {
        console.log('Updating account:', this.selectedAccount);
        this.updateAccount();
      } else {
        console.log('Creating new account');
        this.createAccount();
      }
    } else {
      console.log('Form is invalid:', this.accountForm.errors);
      // Mark all fields as touched to show validation errors
      Object.keys(this.accountForm.controls).forEach(key => {
        this.accountForm.get(key)?.markAsTouched();
      });
    }
  }

  private createAccount() {
    const accountData: CreateAccountRequest = {
      name: this.accountForm.value.name,
      enterpriseId: 1, // Ajuste temporal: asignar un ID de empresa fijo
      industry: this.accountForm.value.industry || undefined,
      address: this.accountForm.value.address || undefined,
      employees: this.accountForm.value.employees ? Number(this.accountForm.value.employees) : undefined,
      website: this.accountForm.value.website || undefined
    };

    this.crmService.createAccount(accountData).subscribe({
      next: (account) => {
        // Force array update to trigger change detection
        this.accounts = [...this.accounts, account];
        this.successMessage = 'Cuenta creada exitosamente';
        this.hideForm();
        this.isLoading = false;
        // Reload all accounts to ensure we have the complete data
        this.loadAccounts();
      },
      error: (error) => {
        this.errorMessage = error.message;
        this.isLoading = false;
      }
    });
  }

  private updateAccount() {
    if (!this.selectedAccount || !this.selectedAccount.id) {
      this.errorMessage = 'Error: No hay cuenta seleccionada para actualizar';
      this.isLoading = false;
      return;
    }

    console.log('Updating account with ID:', this.selectedAccount.id);

    const accountData: UpdateAccountRequest = {
      name: this.accountForm.value.name,
      industry: this.accountForm.value.industry || undefined,
      address: this.accountForm.value.address || undefined,
      employees: this.accountForm.value.employees ? Number(this.accountForm.value.employees) : undefined,
      website: this.accountForm.value.website || undefined
    };

    console.log('Update data:', accountData);

    this.crmService.updateAccount(this.selectedAccount.id, accountData).subscribe({
      next: (updatedAccount) => {
        console.log('Account updated successfully:', updatedAccount);
        // Force array update to trigger change detection
        const index = this.accounts.findIndex(acc => acc.id === updatedAccount.id);
        if (index !== -1) {
          this.accounts = [
            ...this.accounts.slice(0, index),
            updatedAccount,
            ...this.accounts.slice(index + 1)
          ];
        }
        this.successMessage = 'Cuenta actualizada exitosamente';
        this.hideForm();
        this.isLoading = false;
        // Reload all accounts to ensure we have the complete data
        this.loadAccounts();
      },
      error: (error) => {
        console.error('Error updating account:', error);
        this.errorMessage = `Error al actualizar la cuenta: ${error.message}`;
        this.isLoading = false;
      }
    });
  }

  deleteAccount(account: Account) {
    if (!account || !account.id) {
      this.errorMessage = 'Error: No se puede eliminar la cuenta, ID inválido';
      return;
    }

    if (confirm(`¿Estás seguro de que deseas eliminar la cuenta "${account.name}"?`)) {
      this.isLoading = true;
      this.crmService.deleteAccount(account.id).subscribe({
        next: () => {
          this.accounts = this.accounts.filter(acc => acc.id !== account.id);
          this.successMessage = 'Cuenta eliminada exitosamente';
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = error.message;
          this.isLoading = false;
        }
      });
    }
  }

  private clearMessages() {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // Form getters for validation
  get name() { return this.accountForm.get('name'); }
  get industry() { return this.accountForm.get('industry'); }
  get address() { return this.accountForm.get('address'); }
  get employees() { return this.accountForm.get('employees'); }
  get website() { return this.accountForm.get('website'); }
}
