import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ApiKeyService, ApiKey, CreateApiKeyRequest, CreateApiKeyResponse } from '../../services/api-key.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-manage-keys',
  templateUrl: './manage-keys.component.html',
  styleUrls: ['./manage-keys.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule]
})
export class ManageKeysComponent implements OnInit {
  apiKeys: ApiKey[] = [];
  createKeyForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  newApiKey: string | null = null; // To show the newly created key

  constructor(
    private apiKeyService: ApiKeyService,
    private fb: FormBuilder,
    private authService: AuthService
  ) {
    this.createKeyForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]]
    });
  }

  ngOnInit(): void {
    // Check if user has permission to manage API keys
    if (!this.authService.canManageApiKeys()) {
      this.errorMessage = 'You do not have permission to manage API keys. Only members can create and manage API keys.';
      return;
    }
    
    this.loadApiKeys();
  }

  loadApiKeys(): void {
    this.isLoading = true;
    this.apiKeyService.getUserApiKeys().subscribe({
      next: (keys) => {
        this.apiKeys = keys;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Error loading API keys: ' + (error.message || 'Unknown error');
        this.isLoading = false;
      }
    });
  }

  createApiKey(): void {
    if (this.createKeyForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';
      this.newApiKey = null;

      const request: CreateApiKeyRequest = {
        name: this.createKeyForm.value.name
      };

      this.apiKeyService.createApiKey(request).subscribe({
        next: (response: CreateApiKeyResponse) => {
          this.newApiKey = response.key; // Show the key only once
          this.successMessage = `API Key "${response.name}" created successfully. Please copy it now as it won't be shown again.`;
          this.createKeyForm.reset();
          this.loadApiKeys(); // Refresh the list
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = 'Error creating API key: ' + (error.message || 'Unknown error');
          this.isLoading = false;
        }
      });
    }
  }

  deleteApiKey(keyId: number, keyName: string): void {
    if (confirm(`Are you sure you want to delete the API key "${keyName}"? This action cannot be undone.`)) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.apiKeyService.deleteApiKey(keyId).subscribe({
        next: () => {
          this.successMessage = `API Key "${keyName}" deleted successfully.`;
          this.loadApiKeys(); // Refresh the list
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = 'Error deleting API key: ' + (error.message || 'Unknown error');
          this.isLoading = false;
        }
      });
    }
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.successMessage = 'API Key copied to clipboard!';
      setTimeout(() => {
        this.successMessage = '';
        this.newApiKey = null; // Hide the key after copying
      }, 3000);
    }).catch(() => {
      this.errorMessage = 'Failed to copy to clipboard. Please copy manually.';
    });
  }

  // Form getters
  get name() { return this.createKeyForm.get('name'); }
}
