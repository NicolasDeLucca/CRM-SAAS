import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CrmService } from '../../services/crm.service';
import { Contact, Account, CreateContactRequest, UpdateContactRequest } from '../../models';

@Component({
  selector: 'app-contacts',
  templateUrl: './contacts.component.html',
  styleUrl: './contacts.component.scss'
})
export class ContactsComponent implements OnInit {
  contacts: Contact[] = [];
  allContacts: Contact[] = []; // Store all contacts for pagination
  accounts: Account[] = [];
  selectedContact: Contact | null = null;
  selectedAccountId: number | null = null;
  contactForm: FormGroup;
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

  constructor(
    private crmService: CrmService,
    private fb: FormBuilder
  ) {
    this.contactForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      role: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      address: [''],
      accountId: [null, [Validators.required]]
    });
  }

  ngOnInit() {
    this.loadAccounts();
  }

  loadAccounts() {
    this.crmService.getAccounts().subscribe({
      next: (accounts) => {
        this.accounts = accounts;
        console.log("Loaded accounts:", accounts);
        if (accounts.length > 0) {
          this.selectedAccountId = this.selectedAccountId || accounts[0].id!;
          console.log("Selected account ID:", this.selectedAccountId);
          this.loadContactsByAccount(this.selectedAccountId);
        }
      },
      error: (error) => {
        this.errorMessage = error.message;
      }
    });
  }

  loadContactsByAccount(accountId: number) {
    if (!accountId || accountId <= 0) {
      this.errorMessage = "Invalid account ID. Please select a valid account.";
      return;
    }

    this.isLoading = true;
    this.selectedAccountId = accountId;
    this.crmService.getContactsByAccount(accountId).subscribe({
      next: (contacts) => {
        this.allContacts = contacts;
        this.applyPagination();
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.message;
        this.isLoading = false;
      }
    });
  }

  applyPagination() {
    this.totalElements = this.allContacts.length;
    this.totalPages = Math.ceil(this.totalElements / this.pageSize);
    
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.contacts = this.allContacts.slice(startIndex, endIndex);
  }

  onAccountFilterChange(accountId: number) {
    if (accountId) {
      console.log("Account changed to:", accountId);
      this.currentPage = 1; // Reset to first page when changing account
      this.loadContactsByAccount(accountId);
    } else {
      console.log("Invalid accountId:", accountId);
    }
  }

  onAccountSelectionChange(event: any) {
    const selectedAccountId = event.target.value;
    console.log("Account selection changed to:", selectedAccountId, typeof selectedAccountId);
    
    // Convert to number if it's a string
    const accountIdNumber = selectedAccountId === 'null' || selectedAccountId === null ? null : Number(selectedAccountId);
    console.log("Converted accountId:", accountIdNumber);
    
    if (accountIdNumber && accountIdNumber > 0) {
      this.contactForm.patchValue({ accountId: accountIdNumber });
      console.log("Form updated with accountId:", accountIdNumber);
      console.log("Current form value:", this.contactForm.value);
    }
  }

  showCreateForm() {
    console.log("showCreateForm called");
    console.log("Available accounts:", this.accounts);
    console.log("Selected account ID:", this.selectedAccountId);
    
    this.isFormVisible = true;
    this.isEditing = false;
    this.selectedContact = null;
    this.contactForm.reset();
    
    // Ensure we have a valid account selected
    if (this.selectedAccountId && this.selectedAccountId > 0) {
      console.log("Setting accountId to selected:", this.selectedAccountId);
      this.contactForm.patchValue({ accountId: this.selectedAccountId });
    } else if (this.accounts.length > 0) {
      // If no account selected, select the first one
      this.selectedAccountId = this.accounts[0].id!;
      console.log("Setting accountId to first account:", this.selectedAccountId);
      this.contactForm.patchValue({ accountId: this.selectedAccountId });
    }
    
    // Force the form to update the value
    setTimeout(() => {
      if (this.selectedAccountId) {
        this.contactForm.get('accountId')?.setValue(this.selectedAccountId);
        console.log("Form value after timeout:", this.contactForm.value);
      }
    }, 100);
    
    console.log("Form value after patch:", this.contactForm.value);
    this.clearMessages();
  }

  showEditForm(contact: Contact) {
    console.log('showEditForm called with contact:', contact);
    this.isFormVisible = true;
    this.isEditing = true;
    this.selectedContact = contact;
    console.log('selectedContact set to:', this.selectedContact);
    this.contactForm.patchValue({
      name: contact.name,
      role: contact.role,
      email: contact.email,
      phone: contact.phone || '',
      address: contact.address || '',
      accountId: contact.accountId
    });
    this.clearMessages();
  }

  hideForm() {
    this.isFormVisible = false;
    this.isEditing = false;
    this.selectedContact = null;
    this.contactForm.reset();
    this.clearMessages();
  }

  onSubmit() {
    console.log("Form Data:", this.contactForm.value);
    console.log("Form valid:", this.contactForm.valid);
    console.log("Selected Account ID:", this.selectedAccountId);
    console.log("Is Editing:", this.isEditing);
    console.log("Selected Contact:", this.selectedContact);

    if (!this.contactForm.valid) {
      this.errorMessage = "Please fill out all required fields.";
      console.log("Form validation failed.");
      // Mark all fields as touched to show validation errors
      Object.keys(this.contactForm.controls).forEach(key => {
        this.contactForm.get(key)?.markAsTouched();
      });
      return;
    }

    const contactData = { ...this.contactForm.value };

    // Ensure accountId is properly set and is a valid number
    if (!contactData.accountId || contactData.accountId === null || contactData.accountId === '' || isNaN(Number(contactData.accountId))) {
      this.errorMessage = "Please select a valid account before submitting.";
      console.log("Invalid accountId:", contactData.accountId);
      return;
    }

    // Convert to number and validate it's positive
    const accountId = Number(contactData.accountId);
    if (accountId <= 0) {
      this.errorMessage = "Please select a valid account before submitting.";
      console.log("AccountId is not positive:", accountId);
      return;
    }

    contactData.accountId = accountId;
    console.log("Final contactData:", contactData);

    this.clearMessages();

    if (this.isEditing) {
      // Check if we have a valid selected contact for editing
      if (!this.selectedContact || !this.selectedContact.id) {
        this.errorMessage = 'Error: No hay contacto seleccionado para actualizar';
        this.isLoading = false;
        console.error('Selected contact is null or has no ID:', this.selectedContact);
        return;
      }

      // For updates, create proper UpdateContactRequest
      const updateData: UpdateContactRequest = {
        name: contactData.name,
        role: contactData.role,
        email: contactData.email,
        phone: contactData.phone,
        address: contactData.address,
        accountId: contactData.accountId
      };
      this.updateContact(updateData);
    } else {
      this.createContact(contactData);
    }
  }

  private createContact(contactData: CreateContactRequest) {
    this.isLoading = true;
    this.crmService.createContact(contactData).subscribe({
      next: (contact) => {
        // Force array update to trigger change detection
        this.contacts = [...this.contacts, contact];
        this.successMessage = 'Contacto creado exitosamente';
        this.hideForm();
        this.isLoading = false;
        // Reload contacts to ensure we have the complete data
        if (this.selectedAccountId) {
          this.loadContactsByAccount(this.selectedAccountId);
        }
      },
      error: (error) => {
        this.errorMessage = error.message;
        this.isLoading = false;
      }
    });
  }

  private updateContact(contactData: UpdateContactRequest) {
    const contactId = this.selectedContact!.id!;
    console.log('Updating contact with ID:', contactId);
    console.log('Update data:', contactData);

    this.isLoading = true;
    this.crmService.updateContact(contactId, contactData).subscribe({
      next: (updatedContact) => {
        console.log('Contact updated successfully:', updatedContact);
        // Force array update to trigger change detection
        const index = this.contacts.findIndex(cont => cont.id === updatedContact.id);
        if (index !== -1) {
          this.contacts = [
            ...this.contacts.slice(0, index),
            updatedContact,
            ...this.contacts.slice(index + 1)
          ];
        }
        this.successMessage = 'Contacto actualizado exitosamente';
        this.hideForm();
        this.isLoading = false;
        // Reload contacts to ensure we have the complete data
        if (this.selectedAccountId) {
          this.loadContactsByAccount(this.selectedAccountId);
        }
      },
      error: (error) => {
        console.error('Error updating contact:', error);
        this.errorMessage = `Error al actualizar el contacto: ${error.message}`;
        this.isLoading = false;
      }
    });
  }

  deleteContact(contact: Contact) {
    if (!contact || !contact.id) {
      this.errorMessage = 'Error: No se puede eliminar el contacto, ID inválido';
      return;
    }

    if (confirm(`¿Estás seguro de que deseas eliminar el contacto "${contact.name}"?`)) {
      this.isLoading = true;
      this.crmService.deleteContact(contact.id).subscribe({
        next: () => {
          this.allContacts = this.allContacts.filter(cont => cont.id !== contact.id);
          this.applyPagination();
          this.successMessage = 'Contacto eliminado exitosamente';
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = error.message;
          this.isLoading = false;
        }
      });
    }
  }

  getAccountName(accountId: number | undefined): string {
    if (!accountId) return '';
    const account = this.accounts.find(acc => acc.id === accountId);
    return account ? account.name : '';
  }

  // Pagination methods
  onPageChange(page: number) {
    this.currentPage = page;
    this.applyPagination();
  }

  onPageSizeChange(size: number) {
    this.pageSize = size;
    this.currentPage = 1; // Reset to first page when changing page size
    this.applyPagination();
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

  private clearMessages() {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // Form getters for validation
  get name() { return this.contactForm.get('name'); }
  get role() { return this.contactForm.get('role'); }
  get email() { return this.contactForm.get('email'); }
  get phone() { return this.contactForm.get('phone'); }
  get address() { return this.contactForm.get('address'); }
  get accountId() { return this.contactForm.get('accountId'); }
}
