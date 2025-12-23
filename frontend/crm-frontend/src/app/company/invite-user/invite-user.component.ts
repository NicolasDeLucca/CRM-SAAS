import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { CompanyService, InvitationRequest, InvitationResponse, Enterprise } from '../../services/company.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-invite-user',
  templateUrl: './invite-user.component.html',
  styleUrl: './invite-user.component.scss'
})
export class InviteUserComponent implements OnInit {
  inviteForm: FormGroup;
  invitedUsers: InvitationResponse[] = [];
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  currentUser: any;
  enterprises: Enterprise[] = [];
  isSaasAdmin = false;

  availableRoles = [
    { value: 'member', label: 'Member', description: 'Basic access to CRM features' }
  ];

  constructor(
    private fb: FormBuilder,
    private companyService: CompanyService,
    private authService: AuthService
  ) {
    this.inviteForm = this.fb.group({
      emails: this.fb.array([this.createEmailFormGroup()]),
      role: ['member', [Validators.required]],
      enterpriseId: ['', [Validators.required]],
      message: ['']
    });
  }

  ngOnInit() {
    console.log('InviteUserComponent initialized');
    this.currentUser = this.authService.getCurrentUser();
    
    // Check if user has permission to invite users
    if (!this.authService.canInviteUsers()) {
      this.errorMessage = 'You do not have permission to invite users. Only administrators can send invitations.';
      return;
    }
    
    // Check if user is saas_admin
    this.isSaasAdmin = this.authService.isSaasAdmin();
    
    if (this.isSaasAdmin) {
      // SaaS admin can select any enterprise
      this.loadEnterprises();
    } else {
      // Regular admin can only invite to their own enterprise
      if (this.currentUser?.enterpriseId) {
        this.inviteForm.patchValue({ enterpriseId: this.currentUser.enterpriseId });
        this.inviteForm.get('enterpriseId')?.disable();
      } else {
        this.errorMessage = 'You are not associated with any enterprise.';
        return;
      }
    }
    
    this.loadInvitedUsers();
  }

  get emails() {
    return this.inviteForm.get('emails') as FormArray;
  }

  createEmailFormGroup(): FormGroup {
    return this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  addEmailField(): void {
    this.emails.push(this.createEmailFormGroup());
  }

  removeEmailField(index: number): void {
    if (this.emails.length > 1) {
      this.emails.removeAt(index);
    }
  }

  loadInvitedUsers(): void {
    const enterpriseId = this.inviteForm.get('enterpriseId')?.value || this.currentUser?.enterpriseId;
    if (!enterpriseId) {
      return;
    }

    this.companyService.getActiveInvitations(enterpriseId).subscribe({
      next: (invitations) => {
        this.invitedUsers = invitations;
      },
      error: (error) => {
        this.errorMessage = 'Error loading invitations: ' + (error.message || 'Unknown error');
      }
    });
  }

  loadEnterprises(): void {
    this.companyService.getAllEnterprises().subscribe({
      next: (response) => {
        if (response.success && Array.isArray(response.data)) {
          this.enterprises = response.data;
        } else {
          this.errorMessage = 'Invalid response format: Enterprises data is not an array.';
        }
      },
      error: (error) => {
        this.errorMessage = 'Error loading enterprises: ' + (error.message || 'Unknown error');
      }
    });
  }

  onSubmit(): void {
    if (this.inviteForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      // Get enterprise ID from form (for saas_admin) or current user (for regular admin)
      const enterpriseId = this.isSaasAdmin 
        ? this.inviteForm.value.enterpriseId 
        : this.currentUser?.enterpriseId;

      if (!enterpriseId) {
        this.errorMessage = 'Please select an enterprise.';
        this.isLoading = false;
        return;
      }

      const emails = this.emails.value
        .filter((emailObj: any) => emailObj.email && emailObj.email.trim())
        .map((emailObj: any) => emailObj.email.trim());

      if (emails.length === 0) {
        this.errorMessage = 'Please enter at least one valid email address.';
        this.isLoading = false;
        return;
      }

      // Prepare request in the format expected by backend
      const invitationRequest: InvitationRequest = {
        emails: emails,
        role: this.inviteForm.value.role,
        message: this.inviteForm.value.message || '',
        enterpriseId: parseInt(enterpriseId)
      };

      // Send invitations
      this.companyService.inviteUsers(invitationRequest).subscribe({
        next: (response) => {
          this.successMessage = response.message || `Successfully sent ${emails.length} invitation(s).`;
          this.inviteForm.reset();
          this.emails.clear();
          this.emails.push(this.createEmailFormGroup());
          this.loadInvitedUsers(); // Refresh the list
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = 'Error sending invitations: ' + (error.error?.error || error.message || 'Unknown error');
          this.isLoading = false;
        }
      });
    } else {
      this.errorMessage = 'Please fill in all required fields correctly.';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'sent':
      case 'pending':
        return 'badge bg-warning';
      case 'accepted':
        return 'badge bg-success';
      case 'expired':
        return 'badge bg-danger';
      default:
        return 'badge bg-secondary';
    }
  }

  // Legacy methods for template compatibility
  addEmail(): void {
    this.addEmailField();
  }

  removeEmail(index: number): void {
    this.removeEmailField(index);
  }

  resendInvitation(invitation: InvitationResponse): void {
    if (this.currentUser?.enterpriseId) {
      this.isLoading = true;
      const resendRequest: InvitationRequest = {
        emails: [invitation.email],
        role: invitation.role as 'admin' | 'member',
        message: 'Resent invitation',
        enterpriseId: this.currentUser.enterpriseId
      };

      this.companyService.inviteUsers(resendRequest).subscribe({
        next: () => {
          this.successMessage = `Invitation resent to ${invitation.email}`;
          this.loadInvitedUsers();
          this.isLoading = false;
        },
        error: (error: any) => {
          this.errorMessage = 'Error resending invitation: ' + (error.error?.error || error.message || 'Unknown error');
          this.isLoading = false;
        }
      });
    }
  }
}